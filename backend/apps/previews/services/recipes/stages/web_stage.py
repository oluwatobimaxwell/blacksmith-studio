from __future__ import annotations

from collections.abc import Iterable

from apps.previews.services.recipes.service_plan import ServicePlan
from apps.previews.services.recipes.stages.api_stage import ApiStage
from apps.previews.services.recipes.stages.layout import ScaffoldLayout
from apps.previews.services.recipes.stages.shell import Shell

__all__ = ['WebStage']

NGINX = '''server {
    listen 8080;
    root /usr/share/nginx/html;
    location /static/ { try_files $uri =404; expires 7d; }
    location /assets/ { try_files $uri =404; expires 30d; }
    location / { try_files $uri /index.html; }
}
'''


class WebStage:
    """The frontend half, React or Vue: built with Vite and served as
    static files. Both read `VITE_API_URL` and generate their client
    from the same `openapi-ts.config.ts`, so one stage serves either."""

    TARGET = 'web'
    PORT = 8080
    NGINX_PATH = '.preview/nginx.conf'

    def __init__(self, node_image: str, web_image: str) -> None:
        self._node = node_image
        self._web = web_image

    def files(self) -> dict[str, str]:
        return {self.NGINX_PATH: NGINX}

    def dockerfile(self, layout: ScaffoldLayout, api: ApiStage | None, build_args: Iterable[str]) -> str:
        src = layout.frontend_dir
        client = ''
        if api is not None and layout.generates_client:
            client = (
                f'COPY --from=schema {api.SCHEMA_DIR}/{api.schema_file} ./{api.schema_file}\n'
                f'RUN npx openapi-ts --input {api.schema_file} --output src/api/generated\n'
            )
        static = ''
        if api is not None and api.static_dir:
            static = f'COPY --from=api-base {api.static_dir} /usr/share/nginx/html/static\n'
        return f'''
FROM {self._node} AS web-build
WORKDIR /web
COPY {src}/package*.json ./
RUN {Shell.NPM_INSTALL}
COPY {src}/ ./
{client}{Shell.arg_lines(build_args)}RUN npx vite build

FROM {self._web} AS web
COPY {self.NGINX_PATH} /etc/nginx/conf.d/default.conf
COPY --from=web-build /web/dist /usr/share/nginx/html
{static}EXPOSE {self.PORT}
'''

    def service(self, paths: tuple[str, ...]) -> ServicePlan:
        return ServicePlan(
            name='web', label='Frontend', kind='web', target=self.TARGET, port=self.PORT, paths=paths,
            health=('CMD', 'wget', '-q', '-O', '/dev/null', f'http://127.0.0.1:{self.PORT}/'),
        )
