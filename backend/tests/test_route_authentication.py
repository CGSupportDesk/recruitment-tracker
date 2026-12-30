import ast
from pathlib import Path


ROUTE_DECORATORS = {'get', 'post', 'put', 'patch', 'delete'}
PUBLIC_ROUTE_FUNCTIONS = {
    'health',
    'ready',
    'readiness',
    'api_health',
    'staff_login',
    'public_career_roles',
    'public_career_application',
    'public_career_upload',
    'public_career_upload_multipart',
}


def _is_route_decorator(node: ast.expr) -> bool:
    return (
        isinstance(node, ast.Call)
        and isinstance(node.func, ast.Attribute)
        and node.func.attr in ROUTE_DECORATORS
    )


AUTH_DEPENDENCIES = {'current_claims', 'require_hr', 'require_admin'}


def _has_auth_dependency(node: ast.AsyncFunctionDef) -> bool:
    parameters = [*node.args.posonlyargs, *node.args.args, *node.args.kwonlyargs]
    defaults = [*([None] * (len(parameters) - len(node.args.defaults))), *node.args.defaults]
    kw_defaults = node.args.kw_defaults
    for parameter, default in zip(parameters, defaults):
        if isinstance(default, ast.Call) and isinstance(default.func, ast.Name) and default.func.id == 'Depends' and default.args:
            dependency = default.args[0]
            if isinstance(dependency, ast.Name) and dependency.id in AUTH_DEPENDENCIES:
                return True
    return any(
        isinstance(default, ast.Call)
        and isinstance(default.func, ast.Name)
        and default.func.id == 'Depends'
        and default.args
        and isinstance(default.args[0], ast.Name)
        and default.args[0].id in AUTH_DEPENDENCIES
        for default in kw_defaults
        if default is not None
    )


def test_business_routes_require_authentication_dependency():
    source = Path(__file__).parents[1] / 'app' / 'main.py'
    tree = ast.parse(source.read_text(encoding='utf-8'))
    missing = [
        f'{node.name}:{node.lineno}'
        for node in tree.body
        if isinstance(node, ast.AsyncFunctionDef)
        and any(_is_route_decorator(decorator) for decorator in node.decorator_list)
        and node.name not in PUBLIC_ROUTE_FUNCTIONS
        and not _has_auth_dependency(node)
    ]
    assert missing == [], f'Business routes without an auth dependency: {missing}'
