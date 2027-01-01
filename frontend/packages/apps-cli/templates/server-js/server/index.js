import { AppServer } from '@blacksmith/apps-sdk/server'
import { routes } from './routes/index.js'
import { tools } from './tools/index.js'

new AppServer({ routes, tools }).listen()
