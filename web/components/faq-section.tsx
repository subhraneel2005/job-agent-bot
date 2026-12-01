import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faqs } from "@/lib/faqs";
import { cn } from "@/lib/utils";

export function FaqSection({ className }: { className?: string }) {
  return (
    <section className={cn("mx-auto w-full max-w-3xl px-4 py-16 sm:px-6", className)}>
      <div className="text-center">
        <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
          FAQ
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Questions, answered
        </h2>
      </div>

      <Accordion className="mt-8 border-t">
        {faqs.map((faq) => (
          <AccordionItem key={faq.question} value={faq.question}>
            <AccordionTrigger className="py-4">{faq.question}</AccordionTrigger>
            <AccordionContent className="pb-4 text-muted-foreground">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
