import { useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, Globe, Mic, Server, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAppStore } from '@/store/useAppStore';

export function Onboarding() {
  const navigate = useNavigate();
  const { markOnboarded, setUser, mode } = useAppStore();

  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState('');

  const handleNext = async () => {
    if (step === 1) {
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!displayName.trim()) return;
      localStorage.setItem('fluent_name', displayName.trim());
      setStep(3);
      return;
    }

    const name = displayName.trim() || localStorage.getItem('fluent_name') || 'User';
    localStorage.setItem('fluent_name', name);
    setUser({
      id: mode === 'cloud' ? 'cloud-pending' : 'local',
      displayName: name,
      role: 'user',
      createdAt: new Date(),
    });
    markOnboarded();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-bg-secondary p-4">
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-[0.03]" />

      <motion.div
        className="relative z-10 w-full max-w-xl"
        initial={false}
        animate={{ height: 'auto' }}
      >
        <div className="mb-8 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-white shadow-lg"
          >
            <Mic size={32} />
          </motion.div>
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="font-display text-4xl font-bold tracking-tight"
          >
            Welcome to Fluent
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-2 text-lg text-text-muted"
          >
            Your AI-powered English speaking companion
          </motion.p>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-bg-tertiary bg-bg-primary shadow-xl">
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="p-8 sm:p-10"
              >
                <h2 className="mb-6 font-display text-2xl font-semibold">How it works</h2>
                <div className="space-y-6">
                  <Feature
                    icon={Mic}
                    title="Speak naturally"
                    desc="Practice with realistic AI conversations and guided shadowing."
                  />
                  <Feature
                    icon={Check}
                    title="Get feedback"
                    desc="Receive instant corrections on pronunciation, grammar, and fluency."
                  />
                  <Feature
                    icon={Globe}
                    title="Build confidence"
                    desc="Gain the skills to communicate effectively in real-world scenarios."
                  />
                </div>
                <div className="mt-10 flex justify-end">
                  <Button size="lg" onClick={handleNext} className="w-full sm:w-auto">
                    Continue <ArrowRight size={18} className="ml-2" />
                  </Button>
                </div>
              </motion.div>
            ) : step === 2 ? (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="p-8 sm:p-10"
              >
                <div className="mb-6">
                  <h2 className="font-display text-2xl font-semibold">What should we call you?</h2>
                  <p className="mt-2 text-text-muted">This display name will be used across your app and on any shared leaderboard views.</p>
                </div>

                <div className="space-y-4 py-4">
                  <input
                    type="text"
                    placeholder="Your name or nickname"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-3 text-text-primary outline-none transition-all focus:border-accent focus:ring-1 focus:ring-accent"
                    onKeyDown={(e) => e.key === 'Enter' && displayName.trim() && void handleNext()}
                  />
                </div>

                <div className="mt-10 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button size="lg" onClick={handleNext} disabled={!displayName.trim()}>
                    Continue <ArrowRight size={18} className="ml-2" />
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="p-8 sm:p-10"
              >
                <div className="mb-6">
                  <h2 className="font-display text-2xl font-semibold">You’re set up</h2>
                  <p className="mt-2 text-text-muted">
                    This build runs in <strong>{mode === 'local' ? 'Local' : 'Cloud'}</strong> mode. Deployment decides the mode now, so users don’t need to choose it during onboarding.
                  </p>
                </div>

                <div className="space-y-4">
                  {mode === 'local' ? (
                    <Card className="border-accent/10 bg-accent/5 p-5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 rounded-xl bg-accent/10 p-2 text-accent">
                          <KeyRound size={18} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-text-primary">Local build</h3>
                          <p className="mt-1 text-sm leading-relaxed text-text-muted">
                            Your progress stays in this browser. If you want AI features, add your own API keys later in Settings.
                          </p>
                        </div>
                      </div>
                    </Card>
                  ) : (
                    <Card className="border-success/10 bg-success/5 p-5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 rounded-xl bg-success/10 p-2 text-success">
                          <Server size={18} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-text-primary">Cloud build</h3>
                          <p className="mt-1 text-sm leading-relaxed text-text-muted">
                            Your data syncs through the cloud backend, and shared features like the leaderboard work out of the box.
                          </p>
                        </div>
                      </div>
                    </Card>
                  )}
                </div>

                <div className="mt-10 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button size="lg" onClick={handleNext}>
                    Get Started <ArrowRight size={18} className="ml-2" />
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

function Feature({ icon: Icon, title, desc }: { icon: ComponentType<{ size?: number }>; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-4">
      <div className="mt-1 rounded-full bg-accent-light p-3 text-accent">
        <Icon size={24} />
      </div>
      <div>
        <h3 className="font-semibold text-lg text-text-primary">{title}</h3>
        <p className="mt-1 text-sm text-text-muted">{desc}</p>
      </div>
    </div>
  );
}
