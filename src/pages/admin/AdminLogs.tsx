import { Card } from '@/components/ui/Card';

export function AdminLogs() {
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">System Logs</h1>
        <p className="text-text-muted">Review API usage, edge-worker metrics, and system errors.</p>
      </header>

      <Card className="p-0 overflow-hidden text-sm">
        <table className="w-full font-mono text-xs">
          <thead className="bg-bg-secondary border-b border-bg-tertiary text-text-muted">
            <tr>
              <th className="px-6 py-3 text-left font-medium">Timestamp</th>
              <th className="px-6 py-3 text-left font-medium">Type</th>
              <th className="px-6 py-3 text-left font-medium">Message</th>
              <th className="px-6 py-3 text-right font-medium">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bg-tertiary">
            <tr className="hover:bg-bg-tertiary/10">
               <td className="px-6 py-3 text-text-muted">2026-04-04 14:02:11</td>
               <td className="px-6 py-3"><span className="text-danger">ERROR</span></td>
               <td className="px-6 py-3">Failed to transcode audio chunk at WebmMuxer</td>
               <td className="px-6 py-3 text-right">gemini_live</td>
            </tr>
            <tr className="hover:bg-bg-tertiary/10">
               <td className="px-6 py-3 text-text-muted">2026-04-04 13:45:00</td>
               <td className="px-6 py-3"><span className="text-success">INFO</span></td>
               <td className="px-6 py-3">Connected standard web socket proxy pipe</td>
               <td className="px-6 py-3 text-right">Hono Worker</td>
            </tr>
          </tbody>
        </table>
      </Card>
    </div>
  );
}
