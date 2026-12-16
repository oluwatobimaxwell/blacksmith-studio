import type { StepSpec, TurnSpec } from '../ticket-chat'

/** Sofia asking for the chart, and the agent pushing it. */
export const CHART_TURN: TurnSpec = {
  asked: 'Show who owes us the most as a bar chart, and let me click a bar to see their invoices.',
  at: '09:22',
  state: 'succeeded',
  steps: [
    { line: 'writing `frontend/src/pages/overdue/components/owes-most-chart.tsx`' },
    { line: 'editing `frontend/src/pages/overdue/overdue-page.tsx`' },
    {
      kind: 'said',
      line: 'The chart is in, and a bar opens that client’s invoices. Pushed to `ldg-106`, and it is deploying.',
    },
  ],
}

/** The call that deploys the branch again. */
export const DEPLOY_CALL = 'call-deploy-again'

/** What the agent does once handed the log's lines: finds the missing library, adds it, and deploys again. */
export const DEPLOY_FIX_STEPS: StepSpec[] = [
  { line: 'reading `frontend/package.json`' },
  {
    kind: 'said',
    line: 'The new chart uses `recharts`, and I never added it to `package.json`, so the server has nothing to build it with. Adding it now.',
  },
  { line: 'running `npm install recharts`', ref: 'call-install' },
  { line: 'running `npm run build`', ref: 'call-build' },
  { kind: 'said', line: 'It builds here now. I have pushed it, and I am deploying the branch again.' },
  { kind: 'preview', line: JSON.stringify({ tool: 'deploy_branch', why: '' }), ref: DEPLOY_CALL },
  { kind: 'said', line: 'Fixed, and live. The chart is on the overdue page now.' },
]

export const DEPLOY_FIX_OUTPUTS: Record<string, string> = {
  'call-install': 'added 34 packages in 2s\n\nfound 0 vulnerabilities',
  'call-build': 'vite v6.0.3 building for production...\n✓ 846 modules transformed.\n✓ built in 3.41s',
  [DEPLOY_CALL]: 'Deploy succeeded: ldg-106 at d02c7a9 is live.',
}
