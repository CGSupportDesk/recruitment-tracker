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
}


def _is_route_decorator(node: ast.expr) -> bool:
    return (
        isinstance(node, ast.Call)
        and isinstance(node.func, ast.Attribute)
        and node.func.attr in ROUTE_DECORATORS
    )


def _has_dependency_parameter(node: ast.AsyncFunctionDef) -> bool:
    parameters = [*node.args.posonlyargs, *node.args.args, *node.args.kwonlyargs]
    defaults = [*([None] * (len(parameters) - len(node.args.defaults))), *node.args.defaults]
    kw_defaults = node.args.kw_defaults
    for parameter, default in zip(parameters, defaults):
        if isinstance(default, ast.Call) and isinstance(default.func, ast.Name) and default.func.id == 'Depends':
            return True
    return any(
        isinstance(default, ast.Call)
        and isinstance(default.func, ast.Name)
        and default.func.id == 'Depends'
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
        and not _has_dependency_parameter(node)
    ]
    assert missing == [], f'Business routes without Depends(...) authentication: {missing}'
