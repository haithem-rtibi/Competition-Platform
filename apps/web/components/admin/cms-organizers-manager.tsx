'use client';

import React, { useState, useTransition } from 'react';
import type { CompetitionOrganizer } from '@competition/core';
import {
  upsertOrganizerAction,
  deleteOrganizerAction,
  uploadOrganizerPhotoAction,
} from '../../lib/actions/admin';
import {
  Button,
  Card,
  Input,
  Textarea,
  Badge,
  Alert,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Switch,
} from '@competition/ui';
import {
  Users,
  Plus,
  Trash2,
  Edit2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  User,
  Eye,
  FileText,
  Sparkles,
} from 'lucide-react';
import { MarkdownRenderer } from '../common/markdown-renderer';

interface CmsOrganizersManagerProps {
  initialOrganizers: CompetitionOrganizer[];
}

export function CmsOrganizersManager({ initialOrganizers }: CmsOrganizersManagerProps) {
  const [organizers, setOrganizers] = useState<CompetitionOrganizer[]>(initialOrganizers);
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Modal State for Create / Edit
  const [isOpenDialog, setIsOpenDialog] = useState(false);
  const [editingOrganizer, setEditingOrganizer] = useState<Partial<CompetitionOrganizer> | null>(null);

  // CV Preview Modal
  const [previewOrganizer, setPreviewOrganizer] = useState<CompetitionOrganizer | null>(null);

  const handleOpenAdd = () => {
    setEditingOrganizer({
      firstName: '',
      lastName: '',
      roleTitle: '',
      email: '',
      photoUrl: '',
      bioMarkdown: '### About Me\nExperienced software architect and mentor passionate about empowering student innovation.\n\n- **Specialization**: Cloud Architecture, AI Systems\n- **Experience**: 5+ years leading hackathons and developer communities\n- **Contact**: Available for mentorship throughout the competition',
      displayOrder: organizers.length + 1,
      published: true,
    });
    setIsOpenDialog(true);
  };

  const handleOpenEdit = (org: CompetitionOrganizer) => {
    setEditingOrganizer({ ...org });
    setIsOpenDialog(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    const res = await uploadOrganizerPhotoAction(formData);
    setIsUploading(false);

    if (res.success && res.url) {
      setEditingOrganizer((prev) => (prev ? { ...prev, photoUrl: res.url } : prev));
      setNotification({
        type: 'success',
        message: 'Photo uploaded successfully.',
      });
    } else {
      setNotification({
        type: 'error',
        message: res.error || 'Failed to upload photo.',
      });
    }
  };

  const handleSaveOrganizer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrganizer) return;

    if (!editingOrganizer.firstName?.trim() || !editingOrganizer.lastName?.trim() || !editingOrganizer.roleTitle?.trim()) {
      setNotification({
        type: 'error',
        message: 'First name, last name, and role title are required.',
      });
      return;
    }

    startTransition(async () => {
      const res = await upsertOrganizerAction({
        id: editingOrganizer.id,
        first_name: editingOrganizer.firstName || '',
        last_name: editingOrganizer.lastName || '',
        role_title: editingOrganizer.roleTitle || '',
        email: editingOrganizer.email || null,
        photo_url: editingOrganizer.photoUrl || null,
        bio_markdown: editingOrganizer.bioMarkdown || null,
        display_order: Number(editingOrganizer.displayOrder || 0),
        published: editingOrganizer.published ?? true,
      });

      if (res.success) {
        setNotification({
          type: 'success',
          message: editingOrganizer.id ? 'Organizer updated successfully.' : 'Organizer added successfully.',
        });
        setIsOpenDialog(false);
        // Refresh local list
        if (editingOrganizer.id) {
          setOrganizers((prev) =>
            prev.map((o) => (o.id === editingOrganizer.id ? ({ ...o, ...editingOrganizer } as CompetitionOrganizer) : o))
          );
        } else {
          // Re-trigger window reload or optimistic append
          window.location.reload();
        }
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to save organizer.',
        });
      }
    });
  };

  const handleDeleteOrganizer = (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove "${name}" from the organizing team?`)) return;

    startTransition(async () => {
      const res = await deleteOrganizerAction(id);
      if (res.success) {
        setOrganizers((prev) => prev.filter((o) => o.id !== id));
        setNotification({
          type: 'success',
          message: `Organizer "${name}" removed.`,
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to delete organizer.',
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Notifications */}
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

      {/* Action Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Committee & Mentors Directory</h2>
          <p className="text-xs text-muted-foreground">
            Manage jury members, competition organizers, and technical mentors showcased on the public landing page.
          </p>
        </div>
        <Button onClick={handleOpenAdd} className="gap-2 font-semibold shadow-sm">
          <Plus className="h-4 w-4" />
          <span>Add Team Member</span>
        </Button>
      </div>

      {/* Organizers Grid */}
      {organizers.length === 0 ? (
        <Card className="p-10 border border-dashed text-center space-y-3 bg-muted/10">
          <Users className="h-10 w-10 text-muted-foreground mx-auto opacity-50" />
          <h3 className="font-bold text-sm text-foreground">No Organizing Committee Members Yet</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Add professors, club presidents, jury members, or mentors. Visitors can click on them on the landing page to view their Markdown CV.
          </p>
          <Button onClick={handleOpenAdd} variant="outline" size="sm" className="gap-1.5 mt-2">
            <Plus className="h-3.5 w-3.5" />
            <span>Add First Member</span>
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {organizers.map((org) => {
            const fullName = `${org.firstName} ${org.lastName}`;
            return (
              <Card
                key={org.id}
                className="p-5 border bg-card flex flex-col justify-between space-y-4 hover:border-primary/40 transition-all duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {org.photoUrl ? (
                        <img
                          src={org.photoUrl}
                          alt={fullName}
                          className="h-12 w-12 rounded-full object-cover border border-border shadow-2xs"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border border-primary/20">
                          {org.firstName[0]}
                          {org.lastName[0]}
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-sm text-foreground line-clamp-1">{fullName}</h3>
                        <p className="text-xs font-semibold text-primary line-clamp-1">{org.roleTitle}</p>
                      </div>
                    </div>
                    <Badge variant={org.published ? 'default' : 'secondary'} className="text-[10px]">
                      {org.published ? 'Published' : 'Draft'}
                    </Badge>
                  </div>

                  {org.email && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{org.email}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground line-clamp-2 italic">
                      {org.bioMarkdown ? org.bioMarkdown.replace(/[#*`_-]/g, '') : 'No CV summary provided.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPreviewOrganizer(org)}
                    className="text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View CV</span>
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEdit(org)}
                      className="h-8 w-8 p-0"
                      title="Edit Member"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteOrganizer(org.id, fullName)}
                      disabled={isPending}
                      className="h-8 w-8 p-0"
                      title="Delete Member"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={isOpenDialog} onOpenChange={setIsOpenDialog}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <User className="h-5 w-5 text-primary" />
              <span>{editingOrganizer?.id ? 'Edit Committee Member' : 'Add Committee Member'}</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveOrganizer} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">First Name *</label>
                <Input
                  required
                  value={editingOrganizer?.firstName || ''}
                  onChange={(e) =>
                    setEditingOrganizer((prev) => (prev ? { ...prev, firstName: e.target.value } : prev))
                  }
                  placeholder="e.g. Sarah"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Last Name *</label>
                <Input
                  required
                  value={editingOrganizer?.lastName || ''}
                  onChange={(e) =>
                    setEditingOrganizer((prev) => (prev ? { ...prev, lastName: e.target.value } : prev))
                  }
                  placeholder="e.g. Ben Salem"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Role / Title *</label>
                <Input
                  required
                  value={editingOrganizer?.roleTitle || ''}
                  onChange={(e) =>
                    setEditingOrganizer((prev) => (prev ? { ...prev, roleTitle: e.target.value } : prev))
                  }
                  placeholder="e.g. Head of Jury / Lead Organizer"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Email (Optional)</label>
                <Input
                  type="email"
                  value={editingOrganizer?.email || ''}
                  onChange={(e) =>
                    setEditingOrganizer((prev) => (prev ? { ...prev, email: e.target.value } : prev))
                  }
                  placeholder="e.g. sarah@university.edu"
                />
              </div>
            </div>

            {/* Photo Avatar / Upload */}
            <div className="space-y-2 border rounded-lg p-3.5 bg-muted/10">
              <label className="text-xs font-semibold flex items-center justify-between">
                <span>Member Photo / Avatar</span>
                <span className="text-[10px] text-muted-foreground font-normal">Direct URL or upload file (Max 5MB)</span>
              </label>

              <div className="flex items-center gap-3">
                {editingOrganizer?.photoUrl ? (
                  <img
                    src={editingOrganizer.photoUrl}
                    alt="Preview"
                    className="h-12 w-12 rounded-full object-cover border"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground border">
                    <User className="h-6 w-6" />
                  </div>
                )}

                <div className="flex-1 space-y-1.5">
                  <Input
                    value={editingOrganizer?.photoUrl || ''}
                    onChange={(e) =>
                      setEditingOrganizer((prev) => (prev ? { ...prev, photoUrl: e.target.value } : prev))
                    }
                    placeholder="https://example.com/photo.jpg"
                    className="text-xs"
                  />
                </div>

                <div className="relative">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    disabled={isUploading}
                  />
                  <Button type="button" variant="outline" size="sm" disabled={isUploading} className="gap-1.5 text-xs">
                    {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    <span>Upload</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Markdown CV / Bio */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  <span>Bio & CV (Markdown Supported .md)</span>
                </label>
                <span className="text-[10px] text-muted-foreground">Markdown syntax: # headers, **bold**, - lists, [links](url)</span>
              </div>
              <Textarea
                rows={6}
                value={editingOrganizer?.bioMarkdown || ''}
                onChange={(e) =>
                  setEditingOrganizer((prev) => (prev ? { ...prev, bioMarkdown: e.target.value } : prev))
                }
                placeholder="### Biography&#10;&#10;Write detailed curriculum vitae, publications, mentorship areas..."
                className="font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-2">
                <Switch
                  checked={editingOrganizer?.published ?? true}
                  onCheckedChange={(val) =>
                    setEditingOrganizer((prev) => (prev ? { ...prev, published: val } : prev))
                  }
                  id="published-switch"
                />
                <label htmlFor="published-switch" className="text-xs font-semibold cursor-pointer">
                  Publish to Public Landing Page
                </label>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Display Order:</span>
                <Input
                  type="number"
                  className="w-16 h-8 text-xs text-center"
                  value={editingOrganizer?.displayOrder ?? 1}
                  onChange={(e) =>
                    setEditingOrganizer((prev) =>
                      prev ? { ...prev, displayOrder: parseInt(e.target.value, 10) || 0 } : prev
                    )
                  }
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsOpenDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending} className="gap-2 font-semibold">
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Member</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CV Preview Dialog */}
      {previewOrganizer && (
        <Dialog open={!!previewOrganizer} onOpenChange={() => setPreviewOrganizer(null)}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-3">
                {previewOrganizer.photoUrl ? (
                  <img
                    src={previewOrganizer.photoUrl}
                    alt={`${previewOrganizer.firstName} ${previewOrganizer.lastName}`}
                    className="h-12 w-12 rounded-full object-cover border"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                    {previewOrganizer.firstName[0]}
                    {previewOrganizer.lastName[0]}
                  </div>
                )}
                <div>
                  <DialogTitle className="text-base font-bold">
                    {previewOrganizer.firstName} {previewOrganizer.lastName}
                  </DialogTitle>
                  <p className="text-xs font-semibold text-primary">{previewOrganizer.roleTitle}</p>
                </div>
              </div>
            </DialogHeader>

            <div className="pt-3 border-t">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase font-bold tracking-wider mb-2">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>Curriculum Vitae & Bio</span>
              </div>
              <div className="bg-muted/20 p-4 rounded-lg border max-h-96 overflow-y-auto">
                <MarkdownRenderer content={previewOrganizer.bioMarkdown} />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPreviewOrganizer(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
