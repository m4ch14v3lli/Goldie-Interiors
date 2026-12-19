import React from 'react';
import { Box } from 'lucide-react';
import {
  CabinetMaterialId,
  CabinetMaterialOption,
  CounterMaterialId,
  CounterMaterialOption,
  HardwareFinishId,
  HardwareFinishOption,
  LayoutId,
  LayoutOption,
  QuoteBreakdown,
  WhiteLabelConfig,
} from '../data/catalog';
import { StepNumber } from './TopHeader';
import { StepProgressStrip } from './StepProgressStrip';
import { Step1LayoutPicker } from './steps/Step1LayoutPicker';
import { Step2CustomizeFinishes } from './steps/Step2CustomizeFinishes';
import { Step3LeadCapture } from './steps/Step3LeadCapture';
import { Step4EstimateBreakdown } from './steps/Step4EstimateBreakdown';

interface WorkbenchPageProps {
  step: StepNumber;
  onSelectStep: (step: StepNumber) => void;
  onReturnTo3DStudio: () => void;
  onOpenStudioConsole: () => void;
  layoutId: LayoutId;
  onSelectLayout: (id: LayoutId) => void;
  onPrevLayout: () => void;
  onNextLayout: () => void;
  wallLengthMeters: number;
  onChangeWallLength: (meters: number) => void;
  cabinetMaterialId: CabinetMaterialId;
  onSelectCabinetMaterial: (id: CabinetMaterialId) => void;
  counterMaterialId: CounterMaterialId;
  onSelectCounterMaterial: (id: CounterMaterialId) => void;
  hardwareFinishId: HardwareFinishId;
  onSelectHardwareFinish: (id: HardwareFinishId) => void;
  currentLayout: LayoutOption;
  currentCabinetMat: CabinetMaterialOption;
  currentCounterMat: CounterMaterialOption;
  currentHardware: HardwareFinishOption;
  quote: QuoteBreakdown;
  whiteLabel: WhiteLabelConfig;
  leadUnlocked: boolean;
  clientName: string;
  onChangeClientName: (val: string) => void;
  clientWhatsapp: string;
  onChangeClientWhatsapp: (val: string) => void;
  clientEstate: string;
  onChangeClientEstate: (val: string) => void;
  formError: string;
  onFillDemoLead: () => void;
  onSubmitUnlock: (e: React.FormEvent) => void;
  whatsappDeepLink: string;
  onCopySpecSummary: () => void;
  onCaptureSnapshot: () => void;
}

export const WorkbenchPage: React.FC<WorkbenchPageProps> = ({
  step,
  onSelectStep,
  onReturnTo3DStudio,
  onOpenStudioConsole,
  layoutId,
  onSelectLayout,
  onPrevLayout,
  onNextLayout,
  wallLengthMeters,
  onChangeWallLength,
  cabinetMaterialId,
  onSelectCabinetMaterial,
  counterMaterialId,
  onSelectCounterMaterial,
  hardwareFinishId,
  onSelectHardwareFinish,
  currentLayout,
  currentCabinetMat,
  currentCounterMat,
  currentHardware,
  quote,
  whiteLabel,
  leadUnlocked,
  clientName,
  onChangeClientName,
  clientWhatsapp,
  onChangeClientWhatsapp,
  clientEstate,
  onChangeClientEstate,
  formError,
  onFillDemoLead,
  onSubmitUnlock,
  whatsappDeepLink,
  onCopySpecSummary,
  onCaptureSnapshot,
}) => {
  return (
    <div className="min-h-screen w-full bg-[#f4f1ea] text-[#181615] py-6 px-4 sm:px-6 pb-28 overflow-y-auto flex flex-col items-center">
      {/* Top Page Bar: Live Spec Summary & Return to 3D Studio Button */}
      <div className="w-full max-w-2xl mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white border border-[#d6cfc2] shadow-2xs">
        <div className="text-xs text-[#5c554d]">
          <strong className="font-display text-sm text-[#181615]">
            {currentLayout.name}
          </strong>
          <span className="mx-1.5">·</span>
          <span className="font-mono-tabular font-semibold text-[#14532d]">
            {wallLengthMeters.toFixed(1)}m
          </span>
          <span className="mx-1.5">·</span>
          <span>{currentCabinetMat.shortName}</span>
          <span className="mx-1.5">·</span>
          <span>{currentCounterMat.shortName}</span>
        </div>

        <button
          type="button"
          onClick={onReturnTo3DStudio}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs"
        >
          <Box className="w-3.5 h-3.5" />
          <span>View Live 3D Studio</span>
        </button>
      </div>

      {/* Dedicated Full-Page Architectural Studio Workbench Card */}
      <section
        aria-label="Architectural Studio Workbench"
        className="w-full max-w-2xl rounded-3xl bg-[#faf8f4] border border-[#d6cfc2] shadow-md flex flex-col overflow-hidden"
      >
        {/* Part 1: Studio Brand Header & 4-Chapter Switcher */}
        <div className="p-5 sm:p-6 pb-4 bg-white border-b border-[#e4ded3]">
          <StepProgressStrip
            studioName={whiteLabel.studioName}
            cityTag={whiteLabel.cityTag}
            currentStep={step}
            leadUnlocked={leadUnlocked}
            onSelectStep={onSelectStep}
            onOpenStudioConsole={onOpenStudioConsole}
          />
        </div>

        {/* Part 2: Active Chapter Content Body */}
        <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between">
          {step === 1 && (
            <Step1LayoutPicker
              selectedLayoutId={layoutId}
              onSelectLayout={onSelectLayout}
              onPrevLayout={onPrevLayout}
              onNextLayout={onNextLayout}
              onNextStep={() => onSelectStep(2)}
            />
          )}

          {step === 2 && (
            <Step2CustomizeFinishes
              wallLengthMeters={wallLengthMeters}
              onChangeWallLength={onChangeWallLength}
              cabinetMaterialId={cabinetMaterialId}
              onSelectCabinetMaterial={onSelectCabinetMaterial}
              counterMaterialId={counterMaterialId}
              onSelectCounterMaterial={onSelectCounterMaterial}
              hardwareFinishId={hardwareFinishId}
              onSelectHardwareFinish={onSelectHardwareFinish}
              quote={quote}
              leadUnlocked={leadUnlocked}
              onPrevStep={() => onSelectStep(1)}
              onNextStep={() => onSelectStep(leadUnlocked ? 4 : 3)}
            />
          )}

          {step === 3 && (
            <Step3LeadCapture
              currentLayout={currentLayout}
              wallLengthMeters={wallLengthMeters}
              currentCabinetMat={currentCabinetMat}
              currentCounterMat={currentCounterMat}
              currentHardware={currentHardware}
              quote={quote}
              clientName={clientName}
              onChangeClientName={onChangeClientName}
              clientWhatsapp={clientWhatsapp}
              onChangeClientWhatsapp={onChangeClientWhatsapp}
              clientEstate={clientEstate}
              onChangeClientEstate={onChangeClientEstate}
              formError={formError}
              onFillDemoLead={onFillDemoLead}
              onSubmitUnlock={onSubmitUnlock}
              onPrevStep={() => onSelectStep(2)}
            />
          )}

          {step === 4 && (
            <Step4EstimateBreakdown
              clientName={clientName}
              clientEstate={clientEstate}
              currentLayout={currentLayout}
              wallLengthMeters={wallLengthMeters}
              cabinetMaterialId={cabinetMaterialId}
              onSelectCabinetMaterial={onSelectCabinetMaterial}
              currentCabinetMat={currentCabinetMat}
              currentCounterMat={currentCounterMat}
              currentHardware={currentHardware}
              quote={quote}
              whiteLabel={whiteLabel}
              whatsappDeepLink={whatsappDeepLink}
              onCopySpecSummary={onCopySpecSummary}
              onCaptureSnapshot={onCaptureSnapshot}
              onBackToCustomize={() => onSelectStep(2)}
            />
          )}
        </div>
      </section>
    </div>
  );
};
