// Component: decorator that turns a class into an Angular component
// signal: creates a reactive value that Angular tracks for changes
// computed: creates a value that is calculated FROM other signals
//           and updates by itself when they change
import { Component, signal, computed, Input, Output, EventEmitter } from '@angular/core';

// Pipes live in @angular/common. In a standalone component, each pipe
// must be imported and listed in "imports" before the template can use it.
//   DatePipe      -> | date
//   UpperCasePipe -> | uppercase
//   JsonPipe      -> | json
// CHANGED: DecimalPipe (| number) is no longer imported here, because the
// number pipe is now used inside ProgressSummary, not in app.html.
import { DatePipe, UpperCasePipe, JsonPipe } from '@angular/common';

// FormsModule: provides ngModel. Your template does not use ngModel,
// so this import is optional (you can remove it).
import { FormsModule } from '@angular/forms';

// NEW: the child component. To use <app-progress-summary> in app.html,
// the class must be imported here AND listed in "imports" below.
import { ProgressSummary } from './progress-summary';
@Component({
  selector: "app-todo-actions",
  template: `
    <button (click)="edit.emit(index)">edit</button>
    <button (click)="remove.emit(index)">delete</button>
    `,
})
export class TodoActions {
  @Input({required: true}) index!: number;

  @Output() edit = new EventEmitter<number>();
  @Output() remove = new EventEmitter<number>();
}
@Component({
  // CHANGED: DecimalPipe removed, ProgressSummary added.
  imports: [FormsModule, DatePipe, UpperCasePipe, JsonPipe, ProgressSummary,TodoActions],

  // The HTML tag name for this component (<app-root></app-root> in index.html)
  selector: 'app-root',

  // CSS file scoped to this component only
  styleUrl: './app.css',

  // HTML file that defines what this component shows
  templateUrl: './app.html',
})
export class App {
  // Text currently typed in the input box.
  newTodo = signal('');

  // The list of tasks.
  // Every task also has createdAt, a Date object.
  // The date pipe needs a Date (or a timestamp / ISO string) to format.
  todos = signal<{ text: string; done: boolean; createdAt: Date }[]>([]);

  // Position (index) of the task being edited (null = normal "Add" mode)
  editingIndex = signal<number | null>(null);

  // The maximum comfortable task length
  maxLength = 30;

  // Today's date, shown in the header with the date pipe.
  // A plain value (not a signal) because it never changes while the app runs.
  today = new Date();

  // Percentage of finished tasks (0 to 100).
  // computed() re-runs automatically whenever todos changes.
  // This works because toggleDone() REPLACES the object with a copy,
  // so the todos signal notices the change.
  // NOTE: this value is now SENT to the child through [percent]="percentDone()".
  percentDone = computed(() => {
    const list = this.todos();
    if (list.length === 0) return 0; // avoid dividing by zero
    const done = list.filter(todo => todo.done).length;
    return (done / list.length) * 100; // e.g. 33.3333333...
  });

  // Average number of characters per task, e.g. 11.6666...
  // A long decimal on purpose: the number pipe (inside the child) rounds it.
  // NOTE: this value is SENT to the child through [averageLength]="averageLength()".
  averageLength = computed(() => {
    const list = this.todos();
    if (list.length === 0) return 0;
    const total = list.reduce((sum, todo) => sum + todo.text.length, 0);
    return total / list.length;
  });

  // Runs when the user clicks "Add"/"Update" or presses Enter.
  addTodo() {
    const text = this.newTodo().trim();
    if (!text) return;

    const index = this.editingIndex();

    if (index !== null) {
      // EDIT MODE: only the text changes.
      // { ...todo, text } keeps done AND createdAt from the old task.
      this.todos.update(list =>
        list.map((todo, i) => (i === index ? { ...todo, text } : todo))
      );
      this.editingIndex.set(null);
    } else {
      // ADD MODE: new tasks get createdAt: new Date()
      // (the exact moment the task is added).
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