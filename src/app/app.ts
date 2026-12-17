// Component: decorator that turns a class into an Angular component
// signal: creates a reactive value that Angular tracks for changes
import { Component, signal } from '@angular/core';

// NgClass: the directive behind [ngClass]. It must be imported to be used.
import { NgClass } from '@angular/common';

// FormsModule: provides ngModel. Your template no longer uses ngModel,
// so this import is optional now (see the note at the end).
import { FormsModule } from '@angular/forms';

@Component({
  // Things the template needs are listed here (standalone component).
  imports: [FormsModule, NgClass],

  // The HTML tag name for this component (<app-root></app-root> in index.html)
  selector: 'app-root',

  // CSS file scoped to this component only
  styleUrl: './app.css',

  // HTML file that defines what this component shows
  templateUrl: './app.html',
})
export class App {
  // Text currently typed in the input box.
  // Read it with newTodo(), change it with newTodo.set('...')
  newTodo = signal('');

  // The list of tasks. The type { text: string; done: boolean }[] means
  // "an array of objects, each with a text and a done flag".
  // It starts as an empty array.
  todos = signal<{ text: string; done: boolean }[]>([]);

  // Position (index) of the task being edited.
  // null means "not editing", so the form is in normal "Add" mode.
  // number | null means the signal holds either a number or null.
  editingIndex = signal<number | null>(null);

  // NEW: the maximum comfortable task length.
  // The template compares the typed text length with this number.
  maxLength = 30; 

  // Runs when the user clicks "Add"/"Update" or presses Enter.
  // It works in two modes: add a new task, or update the task being edited.
  addTodo() {
    // Read the input and trim spaces from both ends
    const text = this.newTodo().trim();

    // Empty text? Stop here, so no blank tasks are created.
    if (!text) return;

    // Which task are we editing? (null if none)
    const index = this.editingIndex();

    if (index !== null) {
      // EDIT MODE: build a new list with map().
      // For the task at this position, copy it with { ...todo, text }
      // (same "done" value, new text). All other tasks stay as they are.
      this.todos.update(list =>
        list.map((todo, i) => (i === index ? { ...todo, text } : todo))
      );

      // Leave edit mode
      this.editingIndex.set(null);
    } else {
      // ADD MODE: copy the old tasks and add the new one at the end.
      // We create a NEW array (instead of push) so Angular sees the change.
      this.todos.update(list => [...list, { text, done: false }]);
    }

    // Clear the input box in both modes
    this.newTodo.set('');
  }

  // Runs when the user clicks "edit". index is the position of that task.
  editTodo(index: number) {
    // Put the OLD text into the input box.
    // [value]="newTodo()" in the template shows it automatically.
    this.newTodo.set(this.todos()[index].text);

    // Remember which task is being edited
    this.editingIndex.set(index);
  }

  // Runs when the user clicks "Cancel" or presses Escape.
  // Leaves edit mode without saving any change.
  cancelEdit() {
    this.editingIndex.set(null);
    this.newTodo.set('');
  }

  // Runs when a checkbox is clicked. Flips done: true <-> false.
  toggleDone(index: number) {
    // We REPLACE the object with a copy ({ ...todo, done: !todo.done })
    // instead of changing it, so the signal notices the update.
    this.todos.update(list =>
      list.map((todo, i) => (i === index ? { ...todo, done: !todo.done } : todo))
    );
  }

  // Runs when the user clicks "delete". index is the position of that task.
  deleteTodo(index: number) {
    const editing = this.editingIndex();

    // Positions shift after a delete, so the edit position must be fixed:
    if (editing === index) {
      // The task being edited was deleted: cancel the edit.
      this.cancelEdit();
    } else if (editing !== null && editing > index) {
      // The edited task was after the deleted one,
      // so it moved up by one position.
      this.editingIndex.set(editing - 1);
    }

    // filter() keeps every task EXCEPT the one at this position.
    // _ is the item (unused), i is its position.
    this.todos.update(list => list.filter((_, i) => i !== index));
  }
}