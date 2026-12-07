/* RefTidy bootstrap (Zotero 7+) */
var RefTidyPlugin;

function install() {}
function uninstall() {}

async function startup({ id, version, rootURI }) {
  await Zotero.initializationPromise;
  Services.scriptloader.loadSubScript(rootURI + 'subscript.js');
  Services.scriptloader.loadSubScript(rootURI + 'abbrev.js');
  Services.scriptloader.loadSubScript(rootURI + 'plugin.js');
  await RefTidyPlugin.init({ id, version, rootURI });
  for (const win of Zotero.getMainWindows()) RefTidyPlugin.addMenus(win);
}

function onMainWindowLoad({ window }) {
  RefTidyPlugin && RefTidyPlugin.addMenus(window);
}

function onMainWindowUnload({ window }) {
  RefTidyPlugin && RefTidyPlugin.removeMenus(window);
}

function shutdown() {
  if (!RefTidyPlugin) return;
  for (const win of Zotero.getMainWindows()) RefTidyPlugin.removeMenus(win);
  RefTidyPlugin.shutdown();
  RefTidyPlugin = undefined;
}
