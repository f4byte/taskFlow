// Component: decorator that turns a class into an Angular component
// signal: creates a reactive value that Angular tracks for changes
import { Component, signal } from '@angular/core';

// FormsModule: provides the ngModel directive needed for two-way binding
import { FormsModule } from '@angular/forms';

@Component({
  // Components used in the template must be listed here (standalone component).
  // FormsModule gives us [(ngModel)].
  imports: [FormsModule],

  // The HTML tag name for this component (<app-root></app-root> in index.html)
  selector: 'app-root',

  // CSS file that styles only this component
  styleUrl: './app.css',

  // HTML file that defines what this component shows
  templateUrl: './app.html',
})
export class App {
  // Holds the text currently typed in the input box.
  // signal('') means: a reactive value, starting as an empty string.
  // Read it with newTodo(), change it with newTodo.set('...')
  newTodo = signal('');

  // Holds the list of all tasks.
  // The type { text: string; done: boolean }[] means: an array of objects,
  // each with a text (the task name) and done (true if completed).
  // It starts as an empty array [].
  todos = signal<{ text: string; done: boolean }[]>([]);

  // Runs when the user clicks "Add" or presses Enter
  addTodo() {
    // Read the current input value and remove spaces from both ends
    // so "   " (only spaces) becomes "" (empty)
    const text = this.newTodo().trim();

    // If the text is empty, stop here. This prevents blank tasks.
    if (!text) return;

    // update() gives us the current list and lets us return a new one.
    // [...list, {...}] copies all old tasks and adds the new task at the end.
    // We create a NEW array instead of using push(), so Angular detects the change.
    this.todos.update(list => [...list, { text, done: false }]);

    // Clear the input box. Because of two-way binding,
    // setting the signal also clears the text on screen.
    this.newTodo.set('');
  }

  // Runs when the user clicks "delete". index is the position of that task.
  deleteTodo(index: number) {
    // filter() keeps only the items that pass the test.
    // _ is the item (unused), i is its position.
    // i !== index keeps every task EXCEPT the one being deleted.
    this.todos.update(list => list.filter((_, i) => i !== index));
  }
}