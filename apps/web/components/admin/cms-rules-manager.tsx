'use client';

import React, { useState, useTransition } from 'react';
import {
  upsertRuleAction,
  deleteRuleAction,
} from '../../lib/actions/admin';
import {
  Button,
  Input,
  Textarea,
  Card,
  Badge,
  Alert,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@competition/ui';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';

export interface RuleItem {
  id: string;
  title: string;
  content: string;
  display_order: number;
  published: boolean;
}

interface CmsRulesManagerProps {
  initialRules: RuleItem[];
}

export function CmsRulesManager({ initialRules }: CmsRulesManagerProps) {
  const [rules, setRules] = useState<RuleItem[]>(initialRules);
  const [editingRule, setEditingRule] = useState<RuleItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleOpenNew = () => {
    setIsNew(true);
    setEditingRule({
      id: '',
      title: '',
      content: '',
      display_order: rules.length + 1,
      published: true,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule || !editingRule.title.trim() || !editingRule.content.trim()) {
      return;
    }

    startTransition(async () => {
      const res = await upsertRuleAction({
        id: isNew ? undefined : editingRule.id,
        title: editingRule.title,
        content: editingRule.content,
        display_order: editingRule.display_order,
        published: editingRule.published,
      });

      if (res.success) {
        if (isNew) {
          setRules((prev) => [
            ...prev,
            { ...editingRule, id: crypto.randomUUID() },
          ]);
        } else {
          setRules((prev) =>
            prev.map((r) => (r.id === editingRule.id ? editingRule : r))
          );
        }
        setEditingRule(null);
        setNotification({ type: 'success', message: 'Rule saved successfully.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to save rule.' });
      }
    });
  };

  const handleDelete = (ruleId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete rule "${title}"?`)) return;

    startTransition(async () => {
      const res = await deleteRuleAction(ruleId);
      if (res.success) {
        setRules((prev) => prev.filter((r) => r.id !== ruleId));
        setNotification({ type: 'success', message: 'Rule deleted.' });
      } else {
        setNotification({ type: 'error', message: res.error || 'Failed to delete rule.' });
      }
    });
  };

  const handleTogglePublish = (rule: RuleItem) => {
    const updated = !rule.published;
    startTransition(async () => {
      const res = await upsertRuleAction({
        id: rule.id,
        title: rule.title,
        content: rule.content,
        display_order: rule.display_order,
        published: updated,
      });

      if (res.success) {
        setRules((prev) =>
          prev.map((r) => (r.id === rule.id ? { ...r, published: updated } : r))
        );
        setNotification({
          type: 'success',
          message: `Rule ${updated ? 'published' : 'unpublished'}.`,
        });
      }
    });
  };

  return (
    <div className="space-y-4">
      {notification && (
        <Alert
          variant={notification.type === 'error' ? 'destructive' : 'default'}
          className={`flex items-start justify-between py-3 text-xs ${
            notification.type === 'success'
              ? 'border-primary/40 bg-primary/10 text-primary'
              : ''
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-muted-foreground hover:text-foreground text-xs underline"
          >
            Dismiss
          </button>
        </Alert>
      )}

      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">
          {rules.length} Competition Rules Defined
        </span>
        <Button size="sm" onClick={handleOpenNew} className="gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span>Add New Rule</span>
        </Button>
      </div>

      <div className="space-y-3">
        {rules.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground italic border bg-card/60">
            No rules created yet. Click "Add New Rule" to create the official guidelines.
          </Card>
        ) : (
          rules.map((rule, idx) => (
            <Card
              key={rule.id || idx}
              className="p-4 border bg-card/60 backdrop-blur space-y-2 hover:border-primary/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span className="font-mono text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded shrink-0 mt-0.5">
                    #{rule.display_order}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm text-foreground">
                        {rule.title}
                      </h3>
                      <Badge
                        variant={rule.published ? 'default' : 'secondary'}
                        className="text-[10px] px-1.5 py-0"
                      >
                        {rule.published ? 'Published' : 'Draft'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground whitespace-pre-wrap mt-1 leading-relaxed">
                      {rule.content}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleTogglePublish(rule)}
                    className="h-8 px-2 text-xs"
                    title={rule.published ? 'Unpublish' : 'Publish'}
                  >
                    {rule.published ? (
                      <Eye className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsNew(false);
                      setEditingRule(rule);
                    }}
                    className="h-8 px-2 text-xs"
                  >
                    <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(rule.id, rule.title)}
                    className="h-8 px-2 text-xs hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Edit/Create Dialog */}
      {editingRule && (
        <Dialog open={true} onOpenChange={() => setEditingRule(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{isNew ? 'Create Rule' : 'Edit Rule'}</DialogTitle>
              <DialogDescription>
                Define the title, description, and display order for this regulation.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-3 py-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Rule Title *</label>
                <Input
                  value={editingRule.title}
                  onChange={(e) =>
                    setEditingRule({ ...editingRule, title: e.target.value })
                  }
                  placeholder="e.g. Code Originality and Integrity"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Content & Requirements *</label>
                <Textarea
                  value={editingRule.content}
                  onChange={(e) =>
                    setEditingRule({ ...editingRule, content: e.target.value })
                  }
                  placeholder="Full description of the rule..."
                  rows={4}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Display Order</label>
                  <Input
                    type="number"
                    value={editingRule.display_order}
                    onChange={(e) =>
                      setEditingRule({
                        ...editingRule,
                        display_order: parseInt(e.target.value || '1', 10),
                      })
                    }
                    min={1}
                  />
                </div>
                <div className="flex flex-col justify-end pb-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingRule.published}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          published: e.target.checked,
                        })
                      }
                      className="rounded border-input text-primary"
                    />
                    <span>Publish Immediately</span>
                  </label>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingRule(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? 'Saving...' : 'Save Rule'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
