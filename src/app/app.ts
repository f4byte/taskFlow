// Component: decorator that turns a class into an Angular component
// signal: creates a reactive value that Angular tracks for changes
// computed: creates a value that is calculated FROM other signals
// effect: runs a function automatically whenever the signals it reads change
// ViewChild / ElementRef: lets TypeScript grab an element from the template
// NEW (lifecycle): OnInit, OnChanges, SimpleChanges, AfterViewInit, OnDestroy
//   are INTERFACES. "implements X" makes TypeScript check that you wrote the
//   matching method (ngOnInit, ngOnChanges, ...). Angular calls those methods
//   for you at the right moment in the component's life.
import {
  Component, signal, computed, effect, Input, Output, EventEmitter,
  ViewChild, ElementRef,
  OnInit, OnChanges, SimpleChanges, AfterViewInit, OnDestroy,
} from '@angular/core';

// Pipes live in @angular/common (DatePipe -> | date, UpperCasePipe -> | uppercase,
// JsonPipe -> | json). Each pipe used in the template must be listed in "imports".
import { DatePipe, UpperCasePipe, JsonPipe } from '@angular/common';

// FormsModule: provides ngModel. Your template does not use ngModel,
// so this import is optional (you can remove it).
import { FormsModule } from '@angular/forms';

// The child component <app-progress-summary> (unchanged).
import { ProgressSummary } from './progress-summary';

// ======================================================================
//  CHILD: TodoActions  (edit / delete buttons)
//  Lifecycle used here: ngOnChanges
// ======================================================================
@Component({
  selector: "app-todo-actions",
  // title="..." is the tooltip shown when the mouse rests on a button.
  template: `
    <button (click)="edit.emit(index)" [title]="tooltip">edit</button>
    <button (click)="remove.emit(index)" [title]="tooltip">delete</button>
    `,
})
export class TodoActions implements OnChanges {
  @Input({required: true}) index!: number;

  // NEW input: the text of the task this row belongs to.
  // The parent sends it with [taskText]="todo.text" in app.html.
  @Input() taskText = '';

  @Output() edit = new EventEmitter<number>();
  @Output() remove = new EventEmitter<number>();

  // A value that is BUILT FROM the inputs (not an input itself).
  tooltip = '';

  // ngOnChanges(changes: SimpleChanges)
  // WHEN : Angular calls it BEFORE ngOnInit the first time, and then again
  //        every time the parent gives an @Input a NEW value.
  //        (It never runs for a component that has no inputs.)
  // WHY HERE: "tooltip" is calculated from taskText. If we calculated it in
  //        ngOnInit or the constructor, it would run only ONCE and the tooltip
  //        would stay old after the user edits the task or deletes a task
  //        above it (the texts shift up). ngOnChanges re-runs on every change,
  //        so the tooltip is always correct.
  // SimpleChanges: an object with one entry per changed input. Each entry has
  //        previousValue, currentValue and firstChange.
  ngOnChanges(changes: SimpleChanges) {
    const change = changes['taskText'];
    if (change) {
      this.tooltip = `Task: "${change.currentValue}"`;
      // firstChange is true only for the very first value; skip that log.
      if (!change.firstChange) {
        console.log(
          `[TodoActions] text changed: "${change.previousValue}" -> "${change.currentValue}"`
        );
      }
    }
  }
}

// ======================================================================
//  ROOT: App
//  Lifecycle used here: constructor, ngOnInit, ngAfterViewInit, ngOnDestroy
// ======================================================================
@Component({
  imports: [FormsModule, DatePipe, UpperCasePipe, JsonPipe, ProgressSummary, TodoActions],

  // The HTML tag name for this component (<app-root></app-root> in index.html)
  selector: 'app-root',

  // CSS file scoped to this component only
  styleUrl: './app.css',

  // HTML file that defines what this component shows
  templateUrl: './app.html',
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  // Text currently typed in the input box.
  newTodo = signal('');

  // The list of tasks. Every task also has createdAt, a Date object.
  todos = signal<{ text: string; done: boolean; createdAt: Date }[]>([]);

  // Position (index) of the task being edited (null = normal "Add" mode)
  editingIndex = signal<number | null>(null);

  // The maximum comfortable task length
  maxLength = 30;

  // Today's date, shown in the header with the date pipe.
  today = new Date();

  // NEW: a live clock. A signal, because it changes every second.
  clock = signal(new Date());

  // NEW: grabs the <input #todoInput> from app.html.
  // It is NOT available in the constructor or ngOnInit (the HTML does not
  // exist yet). It becomes available in ngAfterViewInit.
  @ViewChild('todoInput') todoInput!: ElementRef<HTMLInputElement>;

  // NEW: remembers the timer id so ngOnDestroy can stop the timer.
  private clockTimerId?: number;

  // NEW: becomes true after the saved tasks were loaded in ngOnInit.
  // The auto-save effect waits for it, so it can never overwrite saved
  // data with the empty starting list.
  private loaded = false;

  // Percentage of finished tasks (0 to 100), sent to the child.
  percentDone = computed(() => {
    const list = this.todos();
    if (list.length === 0) return 0; // avoid dividing by zero
    const done = list.filter(todo => todo.done).length;
    return (done / list.length) * 100; // e.g. 33.3333333...
  });

  // Average number of characters per task, sent to the child.
  averageLength = computed(() => {
    const list = this.todos();
    if (list.length === 0) return 0;
    const total = list.reduce((sum, todo) => sum + todo.text.length, 0);
    return total / list.length;
  });

  // ---------------------------------------------------------------
  // 1. constructor
  // WHEN : runs ONCE, the moment Angular creates the component object.
  //        The HTML does not exist yet and inputs are not set yet.
  // WHY HERE: effect() only works in an "injection context", and the
  //        constructor (and field initializers) is exactly such a place.
  //        So the constructor is the right spot to REGISTER the auto-save.
  //        Keep it light: only wire things up here, do real work in ngOnInit.
  // ---------------------------------------------------------------
  constructor() {
    // Runs whenever todos() changes -> saves the list in the browser.
    effect(() => {
      const list = this.todos(); // reading the signal makes the effect track it
      if (this.loaded) {
        localStorage.setItem('todos', JSON.stringify(list));
      }
    });
  }

  // ---------------------------------------------------------------
  // 2. ngOnInit
  // WHEN : runs ONCE, after the constructor and after Angular set the inputs.
  // WHY HERE: this is the standard place for "start-up work": loading saved
  //        data and starting timers. The constructor should stay simple, and
  //        this keeps the setup code easy to find and easy to test.
  // ---------------------------------------------------------------
  ngOnInit() {
    // (a) Load tasks saved in an earlier visit.
    const saved = localStorage.getItem('todos');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as { text: string; done: boolean; createdAt: string }[];
        // JSON stores dates as text, so turn createdAt back into a Date
        // (the date pipe needs a Date).
        this.todos.set(parsed.map(t => ({ ...t, createdAt: new Date(t.createdAt) })));
      } catch {
        localStorage.removeItem('todos'); // broken data: start fresh
      }
    }
    this.loaded = true; // from now on the effect may save

    // (b) Start the live clock: update the signal every second.
    this.clockTimerId = window.setInterval(() => this.clock.set(new Date()), 1000);
  }

  // ---------------------------------------------------------------
  // 3. ngAfterViewInit
  // WHEN : runs ONCE, after the component's HTML (and its child components)
  //        are created and on the screen.
  // WHY HERE: we want the cursor to be inside the input when the page opens.
  //        That needs the real <input> element (todoInput). It does not exist
  //        in the constructor or ngOnInit, so ngAfterViewInit is the earliest
  //        safe moment. Use it for anything that touches the DOM directly.
  // ---------------------------------------------------------------
  ngAfterViewInit() {
    this.todoInput.nativeElement.focus();
  }

  // ---------------------------------------------------------------
  // 4. ngOnDestroy
  // WHEN : runs ONCE, just before Angular removes the component.
  // WHY HERE: the interval from ngOnInit keeps running by itself. If we do
  //        not stop it, it keeps running after the component is gone
  //        (a memory leak). Rule: whatever you START in ngOnInit
  //        (timers, subscriptions, listeners), you STOP in ngOnDestroy.
  //        (The root component is rarely destroyed, but this is the correct
  //        habit and matters a lot in components that are shown/hidden.)
  // ---------------------------------------------------------------
  ngOnDestroy() {
    clearInterval(this.clockTimerId);
  }

  // ---------------- everything below is unchanged ----------------

  // Runs when the user clicks "Add"/"Update" or presses Enter.
  addTodo() {
    const text = this.newTodo().trim();
    if (!text) return;

    const index = this.editingIndex();

    if (index !== null) {
      // EDIT MODE: only the text changes.
      this.todos.update(list =>
        list.map((todo, i) => (i === index ? { ...todo, text } : todo))
      );
      this.editingIndex.set(null);
    } else {
      // ADD MODE: new tasks get createdAt: new Date()
      this.todos.update(list => [
        ...list,
        { text, done: false, createdAt: new Date() },
      ]);
    }

    this.newTodo.set('');
  }

  // Copies the old text into the input box and remembers the position
  editTodo(index: number) {
    this.newTodo.set(this.todos()[index].text);
    this.editingIndex.set(index);
  }

  // Leaves edit mode without saving
  cancelEdit() {
    this.editingIndex.set(null);
    this.newTodo.set('');
  }

  // Flips done: true <-> false for the task at this position
  toggleDone(index: number) {
    this.todos.update(list =>
      list.map((todo, i) => (i === index ? { ...todo, done: !todo.done } : todo))
    );
  }

  // Deletes the task at this position and fixes the edit position
  deleteTodo(index: number) {
    const editing = this.editingIndex();

    if (editing === index) {
      this.cancelEdit();
    } else if (editing !== null && editing > index) {
      this.editingIndex.set(editing - 1);
    }

    this.todos.update(list => list.filter((_, i) => i !== index));
  }
}