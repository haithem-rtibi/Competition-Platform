import React from 'react';
import { DocsManualViewer } from '@/components/admin/docs/docs-manual-viewer';

export const dynamic = 'force-dynamic';

export default function AdminDocsPage() {
  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 h-[calc(100%+2rem)] sm:h-[calc(100%+3rem)] lg:h-[calc(100%+4rem)] min-h-screen lg:min-h-0 flex flex-col overflow-hidden bg-[#07090e]">
      <DocsManualViewer />
    </div>
  );
}
