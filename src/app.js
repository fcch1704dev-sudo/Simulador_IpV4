import { createModules } from './compositionRoot.js';
import { Store } from './app/Store.js';
import { initialState } from './app/state.js';
import { AppController } from './controllers/AppController.js';
import { LocalPreferences, BrowserClipboard } from './infrastructure/browserAdapters.js';
import { TopBarView } from './views/TopBarView.js';
import { SidebarView } from './views/SidebarView.js';
import { FormView } from './views/FormView.js';
import { StepView } from './views/StepView.js';
import { RailView } from './views/RailView.js';

/* Punto de entrada: se arma la aplicación (modelo → controlador → vistas) y se conecta al Store. */
const $ = (id) => document.getElementById(id);
const modules = createModules();
const store = new Store(initialState());
const controller = new AppController(store, modules, new LocalPreferences(), new BrowserClipboard());

const views = [
  new TopBarView($('topbar'), controller),
  new SidebarView($('sidebar'), controller, modules),
  new FormView($('form'), controller, modules),
  new StepView($('step'), controller),
  new RailView($('rail'), controller),
];
store.subscribe((state) => {
  if (state.moduleId) views.forEach((view) => view.render(state));   // se dibuja cuando ya hay un módulo activo
});
controller.start();
