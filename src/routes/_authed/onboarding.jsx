import { translateUI } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export const Route = createFileRoute("/_authed/onboarding")({
  head: () => ({ meta: [{ title: translateUI("Set up your journey — AyahPath") }] }),
  component: OnboardingWizard,
});