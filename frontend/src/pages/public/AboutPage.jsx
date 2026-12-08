import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Shield, Users, Accessibility } from 'lucide-react';
import PublicNavbar from '../../components/PublicNavbar';
import PublicFooter from '../../components/PublicFooter';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-surface-bg text-ink-main dark:bg-slate-950 dark:text-slate-100">
      <PublicNavbar />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3.5 py-1 text-xs font-semibold text-brand-primary dark:bg-brand-primary/20">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          About SimplifyMe
        </span>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl dark:text-white">
          Making Complex Knowledge Accessible to Everyone
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-secondary dark:text-slate-300">
          SimplifyMe (&ldquo;Understand Anything, Easily.&rdquo;) was built with a simple belief:
          understanding important information should never require a specialized degree or hours of decoding jargon.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {[
            {
              icon: Shield,
              title: 'Meaning & Truth First',
              desc: 'Our AI prompts prioritize factual accuracy, meaning preservation, and honest uncertainty.',
            },
            {
              icon: Accessibility,
              title: 'Inclusive by Design',
              desc: 'Keyboard navigation, screen-reader labels, text scaling, dark mode, and Text-to-Speech come standard.',
            },
            {
              icon: Users,
              title: 'For Every Learner',
              desc: 'Built for students, educators, professionals, multilingual families, and curious minds of all ages.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-bold dark:text-white">{title}</h2>
              <p className="mt-2 text-sm text-ink-secondary dark:text-slate-400">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 card p-6 sm:p-8">
          <h2 className="text-xl font-bold dark:text-white">Start Your Learning Workspace</h2>
          <p className="mt-2 text-sm text-ink-secondary dark:text-slate-400">
            Ready to simplify your first document or study notes? Create an account in under a minute.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/signup" className="btn-primary">Create Free Account</Link>
            <Link to="/contact" className="btn-secondary">Contact Support</Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

