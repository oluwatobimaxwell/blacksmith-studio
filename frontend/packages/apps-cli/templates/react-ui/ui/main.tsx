import { renderApp } from '@blacksmith/apps-react'
import { ErrorPage } from './pages/error/error'
import { routes } from './router/routes'

renderApp(routes, { errorPage: ErrorPage })
