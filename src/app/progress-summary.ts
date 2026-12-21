// NEW FILE: src/app/progress-summary.ts
//
// This is a CHILD component. The parent (App) will send data INTO it.
// That "data coming in from the parent" is exactly what @Input() is for.

// Component: decorator that turns a class into a component
// Input:     decorator that marks a property as "can receive a value from the parent"
import { Component, Input } from '@angular/core';

// The number pipe moved here, because the template that uses it moved here.
// (Each standalone component imports its own pipes.)
import { DecimalPipe } from '@angular/common';

@Component({
  // Parent will write <app-progress-summary></app-progress-summary>
  selector: 'app-progress-summary',

  // Only DecimalPipe (| number) is needed in this small template.
  imports: [DecimalPipe],

  // Inline template (short enough to live here).
  // NOTE: inside the child we read the inputs as PLAIN properties:
  //   percent        (NOT percent())
  // because @Input() properties are normal class fields, not signals.
  template: `
    <p>
      {{ label }}: {{ percent | number:'1.0-0' }}% done
      | Average length: {{ averageLength | number:'1.1-1' }} characters
    </p>
  `,
})
export class ProgressSummary {
  // ------------------------------------------------------------------
  // 1) @Input({ required: true })  ->  the parent MUST provide this.
  // ------------------------------------------------------------------
  // - If the parent forgets [percent]="...", Angular shows a COMPILE
  //   ERROR (red underline in the editor + build fails). A bug is caught
  //   before the app even runs.
  // - Use it when the component cannot work without the value.
  // - The "!" after the name is TypeScript's "definite assignment" mark.
  //   It means: "I promise this will have a value. Angular sets it
  //   after the object is created, so there is no value in the constructor."
  @Input({ required: true }) percent!: number;
  @Input({ required: true }) averageLength!: number;

  // ------------------------------------------------------------------
  // 2) @Input()  ->  OPTIONAL. The parent may provide it or skip it.
  // ------------------------------------------------------------------
  // - Because it is optional, give it a DEFAULT value.
  //   If the parent does not send a label, 'Progress' is used.
  // - If the parent does send one, it replaces this default.
  @Input() label = 'Progress';
}