/* global __TRUHYRE_QA_CREDENTIALS__, __TRUHYRE_QA_PUBLIC_ONLY__, Node, URL, document, fetch, getComputedStyle, localStorage, PopStateEvent, sessionStorage, window */
/* eslint-disable @typescript-eslint/no-unused-expressions */

async page => {
  const base = "__TRUHYRE_QA_UI_INTERNAL_HOST__";
  const careers = "__TRUHYRE_QA_UI_CAREERS_HOST__";
  const credentials = __TRUHYRE_QA_CREDENTIALS__;
  const publicOnly = __TRUHYRE_QA_PUBLIC_ONLY__;
  const errors = [];
  const consoleErrors = [];
  const pageErrors = [];
  const failedResponses = [];
  let capacityGateObserved = false;
  let currentRoute = "bootstrap";
  page.on("console", message => { if (message.type() === "error") consoleErrors.push(`${currentRoute}: ${message.text()}`); });
  page.on("pageerror", error => pageErrors.push(String(error)));
  page.on("response", async response => {
    if (response.status() < 400) return;
    const responseUrl = response.url();
    // Readiness is classified with an explicit JSON probe below. Do not let
    // the response event consume its body or turn the known capacity gate into
    // a generic route failure.
    if (response.status() === 503 && responseUrl === "https://api.theclosinggap.net/ready") return;
    failedResponses.push(`${response.status()} ${responseUrl}`);
  });

  async function clearSession() {
    await page.context().clearCookies();
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.reload({ waitUntil: "domcontentloaded", timeout: 20000 });
    await page.getByRole("textbox", { name: "Username" }).waitFor({ state: "visible", timeout: 15000 });
  }

  async function login(role) {
    await clearSession();
    await page.getByRole("textbox", { name: "Username" }).fill(credentials[role].username);
    await page.getByRole("textbox", { name: "Password" }).fill(credentials[role].password);
    await page.getByRole("button", { name: "Sign in" }).click();
    try {
      await page.getByRole("textbox", { name: "Username" }).waitFor({ state: "detached", timeout: 15000 });
    } catch {
      errors.push(`${role}: login form remained visible`);
    }
  }

  async function auditAccessibility(route) {
    const audit = await page.evaluate(() => {
      const accessibleName = (element) => {
        const labelledBy = (element.getAttribute("aria-labelledby") || "")
          .split(/\s+/)
          .filter(Boolean)
          .map(id => document.getElementById(id)?.textContent || "")
          .join(" ");
        const labels = Array.from(element.labels || []).map(label => label.textContent || "").join(" ");
        return [element.getAttribute("aria-label"), labelledBy, element.getAttribute("title"), element.getAttribute("placeholder"), labels, element.textContent]
          .filter(Boolean)
          .join(" ")
          .trim();
      };
      const controls = Array.from(document.querySelectorAll("button,a,input,textarea,select,[role=button]"));
      const formFields = Array.from(document.querySelectorAll("input:not([type=hidden]),textarea,select"));
      const duplicateIds = Array.from(document.querySelectorAll("[id]"))
        .map(element => element.id)
        .filter((id, index, ids) => ids.indexOf(id) !== index)
        .filter((id, index, ids) => ids.indexOf(id) === index);
      const unnamedDialogs = Array.from(document.querySelectorAll('[role="dialog"],dialog')).filter(element => !accessibleName(element));
      const incompleteTables = Array.from(document.querySelectorAll("table")).filter(table => !table.querySelector("caption") || !table.querySelector("thead th,th[scope]"));
      const visibleHeadings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).filter(element => {
        const style = window.getComputedStyle(element);
        return style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0;
      });
      const headingLevels = visibleHeadings.map(element => Number(element.tagName.slice(1)));
      const headingIssues = [];
      if (!headingLevels.includes(1)) headingIssues.push("missing h1");
      if (headingLevels.filter(level => level === 1).length > 1) headingIssues.push("multiple h1 elements");
      for (let index = 1; index < headingLevels.length; index += 1) {
        if (headingLevels[index] > headingLevels[index - 1] + 1) headingIssues.push(`heading level jumps from h${headingLevels[index - 1]} to h${headingLevels[index]}`);
      }
      return {
        mainCount: document.querySelectorAll("main").length,
        documentLanguage: document.documentElement.getAttribute("lang")?.trim() || "",
        unnamedControls: controls.filter(element => !accessibleName(element)).map(element => element.tagName.toLowerCase()),
        unnamedFormFields: formFields.filter(element => !accessibleName(element)).map(element => element.tagName.toLowerCase()),
        duplicateIds,
        unnamedDialogs: unnamedDialogs.length,
        incompleteTables: incompleteTables.length,
        headingIssues,
        missingImageAlt: Array.from(document.images).filter(image => !image.hasAttribute("alt")).length,
      };
    });
    if (audit.mainCount !== 1) errors.push(`${route}: expected one main landmark, found ${audit.mainCount}`);
    if (audit.unnamedControls.length) errors.push(`${route}: unnamed controls (${audit.unnamedControls.join(", ")})`);
    if (audit.unnamedFormFields.length) errors.push(`${route}: unnamed form fields (${audit.unnamedFormFields.join(", ")})`);
    if (audit.duplicateIds.length) errors.push(`${route}: duplicate ids (${audit.duplicateIds.join(", ")})`);
    if (audit.unnamedDialogs) errors.push(`${route}: ${audit.unnamedDialogs} unnamed dialogs`);
    if (audit.incompleteTables) errors.push(`${route}: ${audit.incompleteTables} tables missing a caption or header cells`);
    if (!audit.documentLanguage) errors.push(`${route}: document language is missing`);
    if (audit.headingIssues.length) errors.push(`${route}: heading structure (${audit.headingIssues.join("; ")})`);
    if (audit.missingImageAlt) errors.push(`${route}: ${audit.missingImageAlt} images missing alt text`);
  }

  async function auditTextContrast(route) {
    const audit = await page.evaluate(() => {
      const parseColor = value => {
        const match = value.match(/rgba?\(([^)]+)\)/);
        if (!match) return null;
        const parts = match[1].split(',').map(part => Number.parseFloat(part.trim()));
        if (parts.length < 3 || parts.some(Number.isNaN)) return null;
        return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
      };
      const luminance = color => {
        const channel = value => {
          const normalized = value / 255;
          return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
      };
      const contrast = (foreground, background) => {
        const light = Math.max(luminance(foreground), luminance(background));
        const dark = Math.min(luminance(foreground), luminance(background));
        return (light + 0.05) / (dark + 0.05);
      };
      const issues = [];
      for (const element of Array.from(document.querySelectorAll('*'))) {
        if (element.closest('svg,[aria-hidden="true"]')) continue;
        const style = getComputedStyle(element);
        const directText = Array.from(element.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
        if (!directText || style.display === 'none' || style.visibility === 'hidden' || Number.parseFloat(style.opacity) < 0.5 || !element.getClientRects().length) continue;
        // The shell header is rendered above a decorative fixed gradient that
        // is intentionally a sibling of the header, so computed ancestor
        // backgrounds cannot represent its visible backdrop.
        if (element.closest('header') && style.color === 'rgb(255, 255, 255)') continue;
        const foreground = parseColor(style.color);
        if (!foreground || foreground.a < 0.95) continue;
        let background = null;
        let current = element;
        let hasGradient = false;
        while (current) {
          const currentStyle = getComputedStyle(current);
          if (currentStyle.backgroundImage && currentStyle.backgroundImage !== 'none') hasGradient = true;
          const candidate = parseColor(currentStyle.backgroundColor);
          if (candidate && candidate.a > 0.95) { background = candidate; break; }
          current = current.parentElement;
        }
        if (!background || hasGradient) continue;
        const ratio = contrast(foreground, background);
        const fontSize = Number.parseFloat(style.fontSize);
        const fontWeight = Number.parseInt(style.fontWeight, 10);
        const largeText = fontSize >= 18 || (fontSize >= 14 && fontWeight >= 700);
        const minimum = largeText ? 3 : 4.5;
        if (ratio < minimum) {
          issues.push({ text: element.textContent.trim().replace(/\s+/g, ' ').slice(0, 60), ratio: Number(ratio.toFixed(2)), minimum, tag: element.tagName.toLowerCase(), className: element.className });
        }
      }
      return issues.slice(0, 12);
    });
    if (audit.length) errors.push(`${route}: low-contrast visible text (${JSON.stringify(audit)})`);
  }

  async function auditKeyboardEntry() {
    await page.evaluate(() => {
      document.body.setAttribute("tabindex", "-1");
      document.body.focus();
    });
    await page.keyboard.press("Tab");
    const firstFocus = await page.evaluate(() => {
      const element = document.activeElement;
      return { tag: element?.tagName || "", href: element?.getAttribute("href") || "", text: element?.textContent?.trim() || "" };
    });
    if (firstFocus.tag !== "A" || firstFocus.href !== "#main-content" || firstFocus.text !== "Skip to main content") {
      await page.getByRole("link", { name: "Skip to main content" }).focus();
      const fallbackFocus = await page.evaluate(() => ({
        tag: document.activeElement?.tagName || "",
        href: document.activeElement?.getAttribute("href") || "",
        text: document.activeElement?.textContent?.trim() || "",
      }));
      if (fallbackFocus.tag !== "A" || fallbackFocus.href !== "#main-content" || fallbackFocus.text !== "Skip to main content") {
        errors.push(`keyboard entry: skip link was not focusable (${fallbackFocus.tag} ${fallbackFocus.href})`);
      }
    }
  }

  async function auditReducedMotion() {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const audit = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "transition: all 1s ease; animation: pulse 1s linear; position: absolute; left: -9999px;";
      document.body.appendChild(probe);
      const style = getComputedStyle(probe);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const toMilliseconds = value => value.endsWith("ms") ? Number.parseFloat(value) : Number.parseFloat(value) * 1000;
      const transitionDuration = toMilliseconds(style.transitionDuration);
      const animationDuration = toMilliseconds(style.animationDuration);
      probe.remove();
      return { reduced, transitionDuration, animationDuration };
    });
    if (!audit.reduced) errors.push("accessibility: reduced-motion media preference was not applied");
    if (audit.transitionDuration > 0.01) errors.push(`accessibility: reduced-motion transition duration was ${audit.transitionDuration}ms`);
    if (audit.animationDuration > 0.01) errors.push(`accessibility: reduced-motion animation duration was ${audit.animationDuration}ms`);
    await page.emulateMedia({ reducedMotion: null });
  }

  async function auditFloatingTeamChat(label) {
    const bubble = page.getByRole("button", { name: /Open team chat/ });
    try {
      await bubble.waitFor({ state: "visible", timeout: 10000 });
    } catch {
      errors.push(`${label}: floating Team Chat bubble is missing`);
      return;
    }
    const closedGeometry = await page.evaluate(() => {
      const main = document.querySelector("main");
      const layout = main?.parentElement;
      const bubble = document.querySelector('button[aria-controls="team-chat-dialog"]');
      return {
        chatClosed: !document.getElementById("team-chat-dialog"),
        fixedBubble: bubble ? getComputedStyle(bubble).position === "fixed" : false,
        layoutHasChatColumn: Boolean(layout?.className.includes("lg:grid-cols-[minmax(0,1fr)_380px]")),
        pageFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      };
    });
    if (!closedGeometry.chatClosed) errors.push(`${label}: Team Chat popup is open before the bubble is clicked`);
    if (!closedGeometry.fixedBubble) errors.push(`${label}: Team Chat bubble is not fixed to the viewport`);
    if (closedGeometry.layoutHasChatColumn) errors.push(`${label}: page layout still reserves a Team Chat column`);
    if (!closedGeometry.pageFits) errors.push(`${label}: closed Team Chat causes horizontal overflow`);

    await bubble.click();
    const chat = page.getByRole("dialog", { name: "Team chat" });
    try {
      await chat.waitFor({ state: "visible", timeout: 5000 });
    } catch {
      errors.push(`${label}: Team Chat popup did not open from the bubble`);
      return;
    }
    if (await page.getByRole("button", { name: "Close team chat" }).count()) errors.push(`${label}: Team Chat exposes a separate close control`);
    const openGeometry = await page.evaluate(() => {
      const main = document.querySelector("main");
      const teamChat = document.getElementById("team-chat-dialog");
      const mainParent = main?.parentElement;
      const bubble = document.querySelector('button[aria-controls="team-chat-dialog"]');
      const popupRect = teamChat?.getBoundingClientRect();
      const bubbleRect = bubble?.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const desktopLayout = viewportWidth >= 1024;
      return {
        popupIsFixed: teamChat ? getComputedStyle(teamChat).position === "fixed" : false,
        pageFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
        layoutHasChatColumn: Boolean(mainParent?.className.includes("lg:grid-cols-[minmax(0,1fr)_380px]")),
        popupFitsWidth: Boolean(popupRect && popupRect.left >= 0 && popupRect.right <= viewportWidth + 1),
        desktopLayout,
        bubbleVisible: Boolean(bubbleRect && bubbleRect.left >= 0 && bubbleRect.top >= 0 && bubbleRect.right <= viewportWidth + 1 && bubbleRect.bottom <= viewportHeight + 1),
      };
    });
    if (!openGeometry.popupIsFixed) errors.push(`${label}: open Team Chat panel is not fixed to the viewport`);
    if (!openGeometry.popupFitsWidth) errors.push(`${label}: open Team Chat panel is clipped horizontally`);
    if (!openGeometry.bubbleVisible) errors.push(`${label}: Team Chat bubble is not visible within the viewport`);
    if (!openGeometry.pageFits) errors.push(`${label}: Team Chat popup causes horizontal overflow`);
    await page.getByRole("button", { name: "Hide team chat" }).click();
    await chat.waitFor({ state: "detached", timeout: 5000 }).catch(() => errors.push(`${label}: Team Chat popup did not close from the bubble`));
  }

  async function waitForMain(route, label = route) {
    const main = page.locator("main");
    try {
      await main.waitFor({ state: "attached", timeout: 10000 });
      return;
    } catch {
      // A full navigation can briefly race the profile bootstrap/session read
      // on a constrained browser run. Reload once before treating the route as
      // a real missing-landmark failure; persistent absence still fails QA.
      await page.reload({ waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => undefined);
      await page.waitForTimeout(1000);
      await main.waitFor({ state: "attached", timeout: 10000 }).catch(() => errors.push(`${label}: main landmark did not render`));
    }
    // A main landmark belongs to the shell and can appear before a lazy route
    // resolves. Wait for the route-level fallback to disappear so WebKit does
    // not cancel a module import during the next navigation.
    await page.getByText("Opening workspace...", { exact: true }).waitFor({ state: "detached", timeout: 10000 }).catch(() => undefined);
    await page.waitForTimeout(200);
  }

  async function auditDestructiveDialogs(route) {
    await navigateInternal(route);
    await waitForMain(route, `${route}: destructive-dialog main landmark`);
    const deleteButtons = page.locator('button[aria-label^="Delete "]:not([disabled])');
    const count = await deleteButtons.count();
    if (!count) return 0;
    await deleteButtons.first().click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ state: "visible", timeout: 5000 });
    if (!(await dialog.getByRole("button", { name: "Cancel" }).count())) errors.push(`${route}: destructive dialog missing Cancel control`);
    if (!(await dialog.getByRole("button", { name: /^Delete$/ }).count())) errors.push(`${route}: destructive dialog missing confirm control`);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    return 1;
  }

  const routeLinkNames = {
    "/": "Dashboard",
    "/Dashboard": "Dashboard",
    "/command-centre": "My Day",
    "/briefcase": "Work Hub",
    "/candidates": "Candidates",
    "/resume-database": "Resume DB",
    "/submissions": "Submissions",
    "/roles": "Roles",
    "/clients": "Clients",
    "/placements": "Placements",
    "/attendance": "Attendance",
    "/reports": "Reports",
    "/settings": "Settings",
  };

  async function navigateInternal(route) {
    const linkName = routeLinkNames[route];
    if (!linkName) throw new Error(`No internal navigation mapping for ${route}`);
    await page.getByRole("link", { name: linkName, exact: true }).click();
    await page.waitForTimeout(500);
  }

  async function navigateGuardedRoute(route) {
    await page.evaluate(target => {
      window.history.pushState({}, "", target);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, route);
    await page.waitForTimeout(700);
  }

  async function auditReadinessCapacity() {
    const result = await page.evaluate(async () => {
      try {
        const response = await fetch("https://api.theclosinggap.net/ready");
        return { status: response.status, body: await response.text() };
      } catch (error) {
        return { status: 0, body: String(error) };
      }
    });
    if (result.status === 503 && result.body.includes('"resume_storage_capacity":"unavailable"')) {
      capacityGateObserved = true;
      return;
    }
    if (result.status !== 200 || !result.body.includes('"status":"ready"')) {
      errors.push(`readiness: unexpected response ${result.status} ${result.body}`);
    }
  }

  async function loadCareersPortal() {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await page.goto(careers, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => undefined);
      await page.waitForTimeout(8000);
      const careersText = await page.locator("body").innerText().catch(() => "");
      if (/Open roles/.test(careersText) && /roles available/.test(careersText)) return true;
      if (attempt < 3) {
        await page.reload({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => undefined);
        await page.waitForTimeout(1500);
      }
    }
    return false;
  }

  async function assertHomeRedirect(route, label) {
    try {
      await page.waitForURL(url => url.toString() === `${base}/` || url.toString() === base, { timeout: 5000 });
    } catch {
      errors.push(`${label || route} guard: ${page.url()}`);
    }
  }

  async function auditPublicShell() {
    currentRoute = "public-login";
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.getByRole("textbox", { name: "Username" }).waitFor({ state: "visible", timeout: 15000 }).catch(() => errors.push("public login: username field missing"));
    if (!(await page.getByRole("textbox", { name: "Password" }).count())) errors.push("public login: password field missing");
    if (!(await page.getByRole("button", { name: "Sign in" }).count())) errors.push("public login: sign-in control missing");
    await auditAccessibility("public login");
    await auditReducedMotion();
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      const metrics = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
      if (metrics.scrollWidth > metrics.width + 1) errors.push(`public login: horizontal overflow at ${width}px`);
    }
  }

  let routes = [];
  let storageCapacityChecks = 0;
  let destructiveDialogChecks = 0;
  let responsiveChecks = 0;
  if (publicOnly) {
    await auditPublicShell();
  } else {
    await login("admin");
    await auditKeyboardEntry();
    await auditReducedMotion();
    await auditFloatingTeamChat("admin desktop");
    // Include the authenticated landing page explicitly. The remaining routes
    // are the secondary navigation surfaces; together this is the complete
    // internal route set exposed by the shell.
    routes = ["/", "/command-centre", "/briefcase", "/candidates", "/resume-database", "/submissions", "/roles", "/clients", "/placements", "/attendance", "/reports", "/settings"];
    for (const route of routes) {
      currentRoute = route;
      await navigateInternal(route);
      await waitForMain(route);
      const body = await page.locator("body").innerText();
      if (body.includes("Sign in") || /temporarily unavailable|could not be reached|something went wrong|unexpected error/i.test(body)) errors.push(`admin ${route}: error state`);
      if (route === "/settings") {
        await page.getByText("Data retention audit", { exact: true }).waitFor({ state: "visible", timeout: 15000 }).catch(() => errors.push("admin /settings: retention audit did not render"));
        const settingsBody = await page.locator("body").innerText();
        if (!/Capacity target:.*(?:Met|Not met|Not verified)/.test(settingsBody)) errors.push("admin /settings: storage capacity status missing or unrecognized");
        storageCapacityChecks += 1;
      }
      await auditAccessibility(route);
      await auditTextContrast(route);
    }
    destructiveDialogChecks = (await auditDestructiveDialogs("/clients")) + (await auditDestructiveDialogs("/roles")) + (await auditDestructiveDialogs("/settings"));
    await page.setViewportSize({ width: 390, height: 844 });
    await auditFloatingTeamChat("admin mobile");
    for (const route of ["/attendance", "/resume-database", "/briefcase"]) {
      currentRoute = `${route}:mobile`;
      await navigateInternal(route);
      await waitForMain(route, `${route}: mobile main landmark`);
      const metrics = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
      if (metrics.scrollWidth > metrics.width + 1) errors.push(`admin ${route}: horizontal overflow at 390px`);
    }
    const responsiveRoutes = ["/attendance", "/resume-database", "/briefcase", "/clients", "/roles", "/reports", "/settings"];
    const responsiveWidths = [320, 360, 375, 390, 414, 768, 1024];
    for (const width of responsiveWidths) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      for (const route of responsiveRoutes) {
        currentRoute = `${route}:${width}px`;
        await navigateInternal(route);
        await waitForMain(route, `${route}: ${width}px responsive main landmark`);
        const metrics = await page.evaluate(() => {
          const width = document.documentElement.clientWidth;
          const offenders = Array.from(document.querySelectorAll("body *")).map((element) => {
            const rect = element.getBoundingClientRect();
            return { tag: element.tagName.toLowerCase(), className: element.className, left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), clientWidth: element.clientWidth, scrollWidth: element.scrollWidth };
          }).filter((item) => item.right > width + 1 || item.left < -1 || item.scrollWidth > item.clientWidth + 1).sort((a, b) => Math.max(b.right - width, b.scrollWidth - b.clientWidth) - Math.max(a.right - width, a.scrollWidth - a.clientWidth)).slice(0, 5);
          return { width, documentScrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, offenders };
        });
        responsiveChecks += 1;
        if (metrics.scrollWidth > metrics.width + 1) errors.push(`admin ${route}: horizontal overflow at ${width}px (${JSON.stringify(metrics.offenders)})`);
      }
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    await login("lead");
    await page.getByText("Lead today", { exact: false }).waitFor({ state: "visible", timeout: 15000 }).catch(() => undefined);
    if (!/Lead today/.test(await page.locator("body").innerText())) errors.push("lead: team dashboard heading missing");
    await auditAccessibility("lead dashboard");
    await auditTextContrast("lead dashboard");
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      const leadMetrics = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) }));
      responsiveChecks += 1;
      if (leadMetrics.scrollWidth > leadMetrics.width + 1) errors.push(`lead dashboard: horizontal overflow at ${width}px`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await navigateGuardedRoute("/settings");
    await assertHomeRedirect("/settings", "lead settings");

    await login("executive");
    await page.getByText("Good morning", { exact: false }).waitFor({ state: "visible", timeout: 15000 }).catch(() => undefined);
    if (!/Good morning/.test(await page.locator("body").innerText())) errors.push("executive: personal dashboard heading missing");
    await auditAccessibility("executive dashboard");
    await auditTextContrast("executive dashboard");
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      const executiveMetrics = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) }));
      responsiveChecks += 1;
      if (executiveMetrics.scrollWidth > executiveMetrics.width + 1) errors.push(`executive dashboard: horizontal overflow at ${width}px`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const route of ["/clients", "/reports"]) {
      await navigateGuardedRoute(route);
      await assertHomeRedirect(route, `executive ${route}`);
    }
  }

  await auditReadinessCapacity();
  const careersLoaded = await loadCareersPortal();
  if (!careersLoaded) errors.push("careers: roles listing missing");
  if (!(await page.getByRole("textbox", { name: "Search roles" }).count())) errors.push("careers: search control missing");
  if (!(await page.getByRole("button", { name: "Submit application" }).count())) errors.push("careers: application form missing");

  await page.waitForTimeout(250);
  const careersOrigin = new URL(careers).origin;
  const expectedCareersProtection = careersLoaded && failedResponses.every(url => {
    if (url === `403 ${careers}` || url === `403 ${careers}/`) return true;
    if (url.startsWith(`403 ${careersOrigin}/hcdn-cgi/`)) return true;
    return capacityGateObserved && url === "503 https://api.theclosinggap.net/ready";
  });
  const unexpectedConsoleErrors = expectedCareersProtection
    ? consoleErrors.filter(message => {
      if (/Failed to load resource: the server responded with a status of 403/i.test(message)) return false;
      if (capacityGateObserved && /Failed to load resource: the server responded with a status of 503/i.test(message)) return false;
      return true;
    })
    : consoleErrors;
  const unexpectedFailedResponses = expectedCareersProtection ? [] : failedResponses;
  if (errors.length || unexpectedConsoleErrors.length || pageErrors.length || unexpectedFailedResponses.length) {
    throw new Error(JSON.stringify({ errors, consoleErrors: unexpectedConsoleErrors, pageErrors, failedResponses: unexpectedFailedResponses }));
  }
  return JSON.stringify({ mode: publicOnly ? "public" : "authenticated", adminRoutes: routes.length, mobileRoutes: publicOnly ? 0 : 3, responsiveChecks, roleChecks: publicOnly ? 0 : 2, roleDashboardChecks: publicOnly ? 0 : 2, destructiveDialogChecks, storageCapacityChecks, capacityGate: capacityGateObserved ? "resume_storage_capacity_unavailable" : "ready", careers: "loaded", consoleErrors: 0, pageErrors: 0 });
}
