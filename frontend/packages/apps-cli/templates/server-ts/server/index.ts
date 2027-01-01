import { AppServer } from '@blacksmith/apps-sdk/server'
import { routes } from './routes'
import { tools } from './tools'

new AppServer({ routes, tools }).listen()
