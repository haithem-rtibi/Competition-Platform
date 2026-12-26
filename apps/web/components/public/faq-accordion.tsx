'use client';

import React, { useState } from 'react';
import type { CmsFaqItem } from '@competition/core';
import { Card } from '@competition/ui';
import { HelpCircle, ChevronDown } from 'lucide-react';

interface FaqAccordionProps {
  faqs?: CmsFaqItem[];
  badge?: string;
  title?: string;
  subtitle?: string;
}

export function FaqAccordion({
  faqs,
  badge = 'Got Questions?',
  title = 'Frequently Asked Questions',
  subtitle = 'Everything you need to know about team eligibility, submission guidelines, and event logistics.',
}: FaqAccordionProps) {
  if (!faqs || faqs.length === 0) return null;

  // Track which FAQ items are open (first item open by default)
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  const toggleIndex = (index: number) => {
    setOpenIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  return (
    <section className="w-full py-16 sm:py-20 border-b bg-muted/5">
      <div className="container mx-auto max-w-4xl px-4 sm:px-6 space-y-10">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>{badge}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            {subtitle}
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIndices.includes(idx);

            return (
              <Card
                key={idx}
                className="overflow-hidden border bg-card/70 transition-all duration-200 hover:border-primary/40"
              >
                <button
                  type="button"
                  onClick={() => toggleIndex(idx)}
                  className="w-full flex items-center justify-between p-4 sm:p-5 text-left font-bold text-sm sm:text-base text-foreground focus:outline-hidden"
                  aria-expanded={isOpen}
                >
                  <span className="pr-4">{faq.question}</span>
                  <div
                    className={`h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 bg-primary/10 text-primary' : 'text-muted-foreground'
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-5 pt-0 sm:px-5 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/40 mt-1 pt-3 animate-in fade-in-0 duration-200">
                    {faq.answer}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
