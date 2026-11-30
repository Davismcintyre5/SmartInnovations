const QUESTIONS = [
  {
    question: 'Who can use the innovation hub?',
    answer: 'Anyone interested in practical innovation can explore public projects and ideas. Create an account to share your own work and connect with the community.',
  },
  {
    question: 'How do I publish an innovation?',
    answer: 'Register for an account, complete your profile, and submit your innovation through the portal. Submissions may be reviewed before they are published.',
  },
  {
    question: 'Can I collaborate with an innovator?',
    answer: 'Yes. Open a published innovation and use Contact owner to send a message. You can contact the owner without an account; include your email so they can reply.',
  },
  {
    question: 'Is registration always open?',
    answer: 'Registration availability is shown on this site. If registration is closed, you can still browse published innovations and ideas.',
  },
];

export function FAQSection() {
  return (
    <section className="container py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">Good to know</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">Frequently asked questions</h2>
        </div>
        <div className="divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-800 dark:border-gray-800">
          {QUESTIONS.map((item) => (
            <details key={item.question} className="group py-4">
              <summary className="cursor-pointer list-none pr-6 font-semibold text-gray-900 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-gray-100">
                <span className="flex items-center justify-between gap-4">
                  {item.question}
                  <span className="text-xl font-normal text-brand-500 transition-transform group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-gray-600 dark:text-gray-400">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
