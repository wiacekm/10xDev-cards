/**
 * SourceSection - Collapsible section showing AI generation source metadata
 *
 * Displays the source excerpt and character offsets for AI-generated flashcards.
 * Uses Accordion component and is collapsed by default.
 */

import { FileText } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent } from '@/components/ui/card';
import type { SourceSectionProps } from './types';

/**
 * SourceSection component for displaying AI generation source
 */
export function SourceSection({ sourceMetadata }: SourceSectionProps) {
  // Don't render if no source metadata
  if (!sourceMetadata) {
    return null;
  }

  const { excerpt, offsets } = sourceMetadata;

  return (
    <Card>
      <CardContent className="pt-0 pb-0">
        <Accordion type="single" collapsible>
          <AccordionItem value="source" className="border-b-0">
            <AccordionTrigger className="py-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span>Źródło generacji AI</span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4">
                {/* Excerpt */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground">Fragment tekstu źródłowego</h4>
                  <div className="p-3 rounded-md bg-muted/50 border">
                    <p className="text-sm whitespace-pre-wrap break-words">{excerpt}</p>
                  </div>
                </div>

                {/* Offsets info */}
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>
                    Pozycja w tekście:{' '}
                    <span className="font-mono text-foreground">
                      {offsets.start}–{offsets.end}
                    </span>
                  </span>
                  <span>
                    Długość:{' '}
                    <span className="font-mono text-foreground">
                      {offsets.end - offsets.start} znaków
                    </span>
                  </span>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
