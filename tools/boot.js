(function () {
  var loaded = false;
  window.pomponBootReady = function () { loaded = true; };
  window.addEventListener('DOMContentLoaded', function () {
    if (loaded) return;
    var app = document.getElementById('app');
    if (!app) return;
    app.textContent = '';
    var section = document.createElement('section');
    section.className = 'boot-notice';
    section.setAttribute('role', 'alert');
    var title = document.createElement('h1');
    title.textContent = 'Pompon ne peut pas démarrer';
    var body = document.createElement('p');
    body.textContent = 'Essaie de mettre à jour Android System WebView ou Chrome, puis ferme et rouvre Pompon. Ne supprime pas les données de l’application.';
    section.appendChild(title);
    section.appendChild(body);
    app.appendChild(section);
  });
})();
