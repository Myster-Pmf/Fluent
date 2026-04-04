import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function AdminUsers() {
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">User Management</h1>
        <p className="text-text-muted">Monitor and manage registered users across the platform.</p>
      </header>

      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-secondary border-b border-bg-tertiary text-text-muted">
            <tr>
              <th className="px-6 py-4 font-medium uppercase text-xs">User ID</th>
              <th className="px-6 py-4 font-medium uppercase text-xs">Email</th>
              <th className="px-6 py-4 font-medium uppercase text-xs">Role</th>
              <th className="px-6 py-4 font-medium uppercase text-xs text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bg-tertiary">
            {/* Mocked row for visual representation */}
            <tr className="hover:bg-bg-secondary/30 transition-colors">
              <td className="px-6 py-4 font-mono text-xs">usr_12398471203</td>
              <td className="px-6 py-4">admin@fluent.app</td>
              <td className="px-6 py-4"><span className="inline-flex items-center px-2 py-1 rounded-md bg-danger/10 text-danger text-xs font-medium">Admin</span></td>
              <td className="px-6 py-4 text-right">
                <Button variant="secondary" className="h-8 text-xs py-0 px-3">Edit</Button>
              </td>
            </tr>
            <tr className="hover:bg-bg-secondary/30 transition-colors">
              <td className="px-6 py-4 font-mono text-xs">usr_88491273942</td>
              <td className="px-6 py-4">learner@example.com</td>
              <td className="px-6 py-4"><span className="inline-flex items-center px-2 py-1 rounded-md bg-bg-tertiary text-text-primary text-xs font-medium">User</span></td>
              <td className="px-6 py-4 text-right">
                <Button variant="secondary" className="h-8 text-xs py-0 px-3">Edit</Button>
              </td>
            </tr>
          </tbody>
        </table>
        
        <div className="p-4 border-t border-bg-tertiary flex items-center justify-between text-sm text-text-muted">
          <span>Showing 2 of 2 users</span>
          <div className="flex gap-2">
            <Button variant="secondary" disabled className="h-8 text-xs py-0 px-3">Previous</Button>
            <Button variant="secondary" disabled className="h-8 text-xs py-0 px-3">Next</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
