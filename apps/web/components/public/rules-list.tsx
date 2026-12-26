'use client';

import React, { useState, useMemo } from 'react';
import { Card, Input, Badge } from '@competition/ui';
import { Search, ChevronDown, ChevronUp, BookOpen, AlertCircle } from 'lucide-react';

export interface RuleItem {
  id: string;
  title: string;
  content: string;
  display_order: number;
}

interface RulesListProps {
  rules: RuleItem[];
}

export function RulesList({ rules }: RulesListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [openItems, setOpenItems] = useState<Record<string, boolean>>(() => {
    // Open the first 3 items by default
    const initial: Record<string, boolean> = {};
    rules.slice(0, 3).forEach((r) => {
      initial[r.id] = true;
    });
    return initial;
  });

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredRules = useMemo(() => {
    if (!searchQuery.trim()) return rules;
    const query = searchQuery.toLowerCase().trim();
    return rules.filter(
      (r) =>
        r.title.toLowerCase().includes(query) ||
        r.content.toLowerCase().includes(query)
    );
  }, [rules, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Search Filter */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search rules and guidelines..."
          className="pl-9 bg-card"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {filteredRules.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
          <h3 className="font-semibold text-lg">No matching rules found</h3>
          <p className="text-sm text-muted-foreground">
            No rules match the keyword &quot;{searchQuery}&quot;. Try a different search term.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredRules.map((rule, index) => {
            const isOpen = !!openItems[rule.id];
            return (
              <Card
                key={rule.id}
                className="overflow-hidden border transition-all duration-200 hover:border-primary/40"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(rule.id)}
                  className="w-full flex items-center justify-between p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-3.5 pr-4">
                    <Badge variant="outline" className="font-mono text-xs px-2 py-0.5">
                      {String(index + 1).padStart(2, '0')}
                    </Badge>
                    <span className="font-semibold text-base sm:text-lg text-foreground">
                      {rule.title}
                    </span>
                  </div>
                  <div className="text-muted-foreground flex-shrink-0">
                    {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-sm text-muted-foreground leading-relaxed border-t border-muted/50 bg-muted/10 whitespace-pre-line">
                    {rule.content}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
