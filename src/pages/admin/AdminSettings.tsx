import { Card } from '@/components/ui/Card';
import { Toggle } from '@/components/ui/Toggle';
import { Button } from '@/components/ui/Button';

export function AdminSettings() {
  return (
    <div className="mx-auto max-w-4xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">App Settings</h1>
        <p className="text-text-muted">Global functionality toggles and maintenance controls.</p>
      </header>

      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="text-xl font-bold font-display mb-4">Core Feature Flags</h2>
          <div className="divide-y divide-bg-tertiary">
             <div className="flex justify-between py-4">
                <div>
                   <p className="font-semibold text-text-primary">Allow New Registrations</p>
                   <p className="text-sm text-text-muted">Users can sign up for Cloud mode</p>
                </div>
                <Toggle checked={true} onChange={() => {}} />
             </div>
             <div className="flex justify-between py-4">
                <div>
                   <p className="font-semibold text-text-primary">Leaderboard Visibility</p>
                   <p className="text-sm text-text-muted">Show global leaderboard active ranking</p>
                </div>
                <Toggle checked={true} onChange={() => {}} />
             </div>
             <div className="flex justify-between py-4">
                <div>
                   <p className="font-semibold text-text-primary">Enable Live Roleplay</p>
                   <p className="text-sm text-text-muted">Global toggle for the Gemini WS proxy</p>
                </div>
                <Toggle checked={true} onChange={() => {}} />
             </div>
          </div>
          <div className="mt-4 pt-4 border-t border-bg-tertiary flex justify-end">
            <Button>Save Settings</Button>
          </div>
        </Card>
        
        <Card className="p-6 border-danger/30">
          <h2 className="text-xl font-bold font-display mb-2 text-danger">Maintenance Mode</h2>
          <p className="text-sm text-text-muted mb-4">Lock the application down for all non-admin users during db migrations.</p>
          <Button variant="secondary" className="border-danger text-danger hover:bg-danger hover:text-white">Enable Maintenance Mode</Button>
        </Card>
      </div>
    </div>
  );
}
