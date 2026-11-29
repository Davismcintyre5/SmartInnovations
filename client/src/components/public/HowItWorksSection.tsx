import { Lightbulb, Search, UsersRound } from 'lucide-react';

const STEPS = [
  {
    icon: <Lightbulb size={22} />,
    title: 'Share your idea',
    description: 'Present a challenge you want to solve or an innovation already taking shape.',
  },
  {
    icon: <Search size={22} />,
    title: 'Discover possibilities',
    description: 'Explore projects, find inspiration, and see what other innovators are building.',
  },
  {
    icon: <UsersRound size={22} />,
    title: 'Build together',
    description: 'Connect with people who can help move promising ideas forward.',
  },
];

export function HowItWorksSection() {
  return (
    <section className="bg-gray-100 py-16 dark:bg-gray-900/60 sm:py-20">
      <div className="container">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">From inspiration to action</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">How it works</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.title} className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                {step.icon}
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-gray-400">Step {index + 1}</p>
              <h3 className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
