import React from 'react';
import { ONBOARDING_STEPS } from '../content/onboarding.js';

export default function OnboardingCoach({ step, onSkip, demo, onReset, onTravel }) {
  const item = demo || ONBOARDING_STEPS[step];
  if (!item) return null;
  return (
    <aside className="harbor-coach" aria-label="Hướng dẫn nhập môn">
      <div aria-live="polite">
        <span>{demo ? `Chuyến tham quan · ${demo.step}/5` : `Rồng Hồng · ${step + 1}/${ONBOARDING_STEPS.length}`}</span>
        <strong>{item.title}</strong>
        <p>{item.hint}</p>
      </div>
      {demo?.travel && <button type="button" className="harbor-home" onClick={() => onTravel(demo.travel)}>
        {demo.travelLabel}
      </button>}
      <button type="button" className="harbor-home" onClick={demo ? onReset : onSkip}>{demo ? 'Đặt lại' : 'Bỏ qua'}</button>
    </aside>
  );
}
