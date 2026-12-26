'use client';

import React, { useState, useEffect, useTransition } from 'react';
import {
  Button,
  Input,
  Textarea,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Alert,
} from '@competition/ui';
import { MarkdownUploader } from './markdown-uploader';
import { FormattedDate } from '../common/client-date';
import { MarkdownPreview } from './markdown-preview';
import { submitProjectAction, type SubmissionActionState } from '../../lib/actions/submission';
import {
  FileText,
  Eye,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export interface CustomFieldDefinition {
  name: string;
  label: string;
  field_type: 'url' | 'text' | 'textarea' | 'file';
  required: boolean;
  display_order: number;
}

export interface ExistingSubmission {
  githubUrl: string;
  documentationPath: string;
  customFields: Record<string, unknown>;
  submittedAt: string;
}

interface SubmissionFormProps {
  teamId: string;
  customFieldDefs: CustomFieldDefinition[];
  existingSubmission: ExistingSubmission | null;
  isDeadlinePassed: boolean;
  captchaEnabled?: boolean;
  captchaSiteKey?: string | null;
}

export function SubmissionForm({
  teamId,
  customFieldDefs,
  existingSubmission,
  isDeadlinePassed,
  captchaEnabled = false,
  captchaSiteKey = null,
}: SubmissionFormProps) {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<SubmissionActionState | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string>('');

  const [githubUrl, setGithubUrl] = useState(existingSubmission?.githubUrl || '');
  const [documentationPath, setDocumentationPath] = useState(
    existingSubmission?.documentationPath || ''
  );
  const [markdownContent, setMarkdownContent] = useState('');
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (existingSubmission?.customFields) {
      Object.entries(existingSubmission.customFields).forEach(([k, v]) => {
        initial[k] = String(v ?? '');
      });
    }
    return initial;
  });

  const isTestSiteKey =
    !captchaSiteKey ||
    captchaSiteKey === '1x00000000000000000000AA' ||
    captchaSiteKey.startsWith('1x') ||
    captchaSiteKey.includes('test');

  // Initialize Turnstile script if CAPTCHA is enabled
  useEffect(() => {
    if (!captchaEnabled || !captchaSiteKey) {
      setTurnstileToken('mock-turnstile-token');
      return;
    }

    if (isTestSiteKey) {
      setTurnstileToken('mock-turnstile-token');
    }

    const scriptId = 'cf-turnstile-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    const renderWidget = () => {
      if (window.turnstile) {
        try {
          const container = document.getElementById('turnstile-submission-container');
          if (container) {
            container.innerHTML = '';
            window.turnstile.render(container, {
              sitekey: captchaSiteKey,
              callback: (token: string) => {
                setTurnstileToken(token);
              },
              'error-callback': () => {
                console.warn('[Turnstile] Cloudflare widget encountered an error.');
                if (isTestSiteKey) {
                  setTurnstileToken('mock-turnstile-token');
                }
              },
              'expired-callback': () => {
                if (!isTestSiteKey) {
                  setTurnstileToken('');
                }
              },
            });
          }
        } catch (e) {
          console.error('[Turnstile] Render error:', e);
          if (isTestSiteKey) {
            setTurnstileToken('mock-turnstile-token');
          }
        }
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        renderWidget();
      };
      script.onerror = () => {
        console.warn('[Turnstile] Failed to load Cloudflare script.');
        if (isTestSiteKey) {
          setTurnstileToken('mock-turnstile-token');
        }
      };
      document.body.appendChild(script);
    } else if (window.turnstile) {
      renderWidget();
    } else {
      const poll = setInterval(() => {
        if (window.turnstile) {
          clearInterval(poll);
          renderWidget();
        }
      }, 100);
      setTimeout(() => clearInterval(poll), 4000);
    }
  }, [captchaEnabled, captchaSiteKey, isTestSiteKey]);

  const handleCustomFieldChange = (name: string, value: string) => {
    setCustomFieldValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isDeadlinePassed) return;

    const formData = new FormData();
    formData.set('githubUrl', githubUrl);
    formData.set('documentationPath', documentationPath);
    const tokenToSend = turnstileToken || (isTestSiteKey ? 'mock-turnstile-token' : '');
    if (tokenToSend) {
      formData.set('turnstileToken', tokenToSend);
    }

    Object.entries(customFieldValues).forEach(([k, v]) => {
      formData.set(`custom_${k}`, v);
    });

    startTransition(async () => {
      const result = await submitProjectAction(null, formData);
      setState(result);
    });
  };

  return (
    <Card className="border shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-xl font-bold">Project Deliverables</CardTitle>
          {existingSubmission && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Deliverables Submitted</span>
            </span>
          )}
        </div>
        <CardDescription className="text-xs text-muted-foreground leading-relaxed">
          Provide your project&apos;s public GitHub repository and comprehensive documentation. You may update your deliverables anytime prior to the deadline.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          {state?.error && (
            <Alert variant="destructive" className="flex items-start gap-2 py-3 text-xs">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{state.error}</span>
            </Alert>
          )}

          {state?.success && (
            <Alert className="flex items-start gap-2 py-3 text-xs border-primary/30 bg-primary/5 text-primary">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{state.message || 'Submission updated successfully.'}</span>
            </Alert>
          )}

          {/* 1. GitHub Repository URL */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="githubUrl" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <GithubIcon className="h-3.5 w-3.5 text-foreground" />
                <span>GitHub Repository URL <span className="text-destructive">*</span></span>
              </label>
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-primary flex items-center gap-1 hover:underline"
                >
                  <span>Open Repo</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <Input
              id="githubUrl"
              placeholder="https://github.com/organization/project-name"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              required
              disabled={isPending || isDeadlinePassed}
            />
            {state?.fieldErrors?.githubUrl && (
              <p className="text-xs text-destructive">{state.fieldErrors.githubUrl[0]}</p>
            )}
            <p className="text-[11px] text-muted-foreground">
              Repository must be public and accessible for evaluation by competition judges.
            </p>
          </div>

          {/* 2. Markdown Documentation with Live Preview Tabs */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-foreground" />
              <span>Project Documentation (.md) <span className="text-destructive">*</span></span>
            </label>

            <Tabs defaultValue="upload" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="upload" className="gap-1.5 text-xs">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Upload Document</span>
                </TabsTrigger>
                <TabsTrigger value="preview" className="gap-1.5 text-xs">
                  <Eye className="h-3.5 w-3.5" />
                  <span>Rendered Preview</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="upload" className="pt-3">
                <MarkdownUploader
                  teamId={teamId}
                  onContentChange={setMarkdownContent}
                  onPathChange={setDocumentationPath}
                  currentPath={documentationPath}
                />
              </TabsContent>

              <TabsContent value="preview" className="pt-3">
                <MarkdownPreview content={markdownContent} />
              </TabsContent>
            </Tabs>

            {state?.fieldErrors?.documentationPath && (
              <p className="text-xs text-destructive">{state.fieldErrors.documentationPath[0]}</p>
            )}
          </div>

          {/* 3. Custom Dynamic Fields */}
          {customFieldDefs.length > 0 && (
            <div className="space-y-4 pt-4 border-t">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Additional Deliverable Requirements
              </h4>
              {customFieldDefs.map((field) => (
                <div key={field.name} className="space-y-1.5">
                  <label htmlFor={`field_${field.name}`} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {field.label} {field.required && <span className="text-destructive">*</span>}
                  </label>

                  {field.field_type === 'textarea' ? (
                    <Textarea
                      id={`field_${field.name}`}
                      value={customFieldValues[field.name] || ''}
                      onChange={(e) => handleCustomFieldChange(field.name, e.target.value)}
                      required={field.required}
                      disabled={isPending || isDeadlinePassed}
                      rows={3}
                    />
                  ) : (
                    <Input
                      id={`field_${field.name}`}
                      type={field.field_type === 'url' ? 'url' : 'text'}
                      value={customFieldValues[field.name] || ''}
                      onChange={(e) => handleCustomFieldChange(field.name, e.target.value)}
                      required={field.required}
                      disabled={isPending || isDeadlinePassed}
                    />
                  )}

                  {state?.fieldErrors?.[field.name] && (
                    <p className="text-xs text-destructive">{state.fieldErrors[field.name][0]}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Cloudflare Turnstile CAPTCHA */}
          {captchaEnabled && !isDeadlinePassed && (
            <div className="space-y-1 pt-3 border-t">
              <div id="turnstile-submission-container" className="flex justify-center" />
              {!turnstileToken && !isTestSiteKey && (
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  <span>Security verification required before submission</span>
                </div>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t">
          <p className="text-xs text-muted-foreground">
            {isDeadlinePassed ? (
              <span className="text-destructive font-semibold">Submissions are closed.</span>
            ) : existingSubmission ? (
              <span suppressHydrationWarning>
                Last updated: <FormattedDate date={existingSubmission.submittedAt} format="datetime" />
              </span>
            ) : (
              <span>Ready to submit your initial deliverables.</span>
            )}
          </p>

          <Button
            type="submit"
            disabled={
              isPending ||
              isDeadlinePassed ||
              !documentationPath ||
              (captchaEnabled && !isTestSiteKey && !turnstileToken)
            }
            className="w-full sm:w-auto font-semibold gap-2 shadow-sm"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Recording Deliverables...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>{existingSubmission ? 'Update Deliverables' : 'Submit Project'}</span>
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
