# Another `apps` folder on the path, such as one holding a product's own apps, joins this package.
from pkgutil import extend_path

__path__ = extend_path(__path__, __name__)
