/** A FastAPI backend's packages, installed into its own virtual
 *  environment, and its tables, made by Alembic's migrations. */
export const FASTAPI_INSTALL = [
  'python -m venv venv',
  'source venv/bin/activate',
  'pip install -r requirements.txt',
  'python -m alembic upgrade head',
]
