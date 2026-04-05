import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Mic, Globe, Server, Shield, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAppStore } from '@/store/useAppStore';
import { dataService } from '@/lib/dataService';

export function Onboarding() {
  const navigate = useNavigate();
  const { setMode, markOnboarded } = useAppStore();
  
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState('');
  const [selectedMode, setSelectedMode] = useState<'local' | 'cloud' | null>(null);

  const handleNext = async () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2 && displayName.trim().length > 0) {
      localStorage.setItem('fluent_name', displayName.trim());
      setStep(3);
    } else if (step === 3 && selectedMode) {
      setMode(selectedMode);
      
      // Always set user with the display name they entered
      const name = displayName.trim() || localStorage.getItem('fluent_name') || 'User';
      localStorage.setItem('fluent_name', name);
      useAppStore.getState().setUser({ 
        id: selectedMode === 'cloud' ? 'cloud-pending' : 'local', 
        displayName: name, 
        role: 'user', 
        createdAt: new Date() 
      });

      markOnboarded();
      navigate('/');
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-bg-secondary p-4">
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />
      
      <motion.div 
        className="w-full max-w-xl relative z-10"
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

        <div className="relative overflow-hidden rounded-3xl bg-bg-primary shadow-xl border border-bg-tertiary">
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
                  <p className="mt-2 text-text-muted">This display name will be used on the leaderboard.</p>
                </div>

                <div className="space-y-4 py-4">
                   <input 
                      type="text" 
                      placeholder="Your name or nickname"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-3 text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all"
                      onKeyDown={(e) => e.key === 'Enter' && displayName.trim() && handleNext()}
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
                  <h2 className="font-display text-2xl font-semibold">Choose your setup</h2>
                  <p className="mt-2 text-text-muted">Select how you want Fluent to process data</p>
                </div>

                <div className="space-y-4">
                  <button
                    onClick={() => setSelectedMode('local')}
                    className="w-full text-left focus:outline-none"
                  >
                    <Card variant={selectedMode === 'local' ? 'active' : 'standard'} className="transition-all hover:border-accent/50 cursor-pointer">
                      <div className="flex items-start gap-4">
                        <div className="rounded-full bg-accent-light p-3 text-accent mt-1">
                          <Shield size={24} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-text-primary">Local Mode</h3>
                          <p className="mt-1 text-sm text-text-muted">
                            Bring your own API keys. Data stays in your browser's IndexedDB. Recommended for developers.
                          </p>
                        </div>
                        {selectedMode === 'local' && (
                          <div className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white shrink-0 mt-1">
                            <Check size={14} />
                          </div>
                        )}
                      </div>
                    </Card>
                  </button>

                  <button
                    onClick={() => setSelectedMode('cloud')}
                    className="w-full text-left focus:outline-none"
                  >
                    <Card variant={selectedMode === 'cloud' ? 'active' : 'standard'} className="transition-all hover:border-accent/50 cursor-pointer">
                      <div className="flex items-start gap-4">
                        <div className="rounded-full bg-accent-light p-3 text-accent mt-1">
                          <Server size={24} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-text-primary">Cloud Mode <span className="text-xs ml-2 bg-success text-white px-2 py-0.5 rounded-full">Recommended</span></h3>
                          <p className="mt-1 text-sm text-text-muted">
                            Sync across devices. Uses our backend to proxy AI requests. No API keys needed.
                          </p>
                        </div>
                        {selectedMode === 'cloud' && (
                          <div className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white shrink-0 mt-1">
                            <Check size={14} />
                          </div>
                        )}
                      </div>
                    </Card>
                  </button>
                </div>

                <div className="mt-10 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button size="lg" onClick={handleNext} disabled={!selectedMode}>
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

function Feature({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-bg-secondary text-accent border border-bg-tertiary">
        <Icon size={24} />
      </div>
      <div>
        <h3 className="font-semibold text-text-primary text-lg">{title}</h3>
        <p className="text-text-muted">{desc}</p>
      </div>
    </div>
  );
}
