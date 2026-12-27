// Static hosting. Keep saves local and open the live service only by choice.
// If your live address changes, update it here and run npm run build.
const live = (() => {
  const serviceURL = 'https://overdrive-horizon-live-26.newcrust512.chatgpt.site/';
  function cameraLabel() {
    $('viewName').textContent = ['Chase','Low chase','Hood','Cockpit'][config.cam];
  }
  function panel(id, parent) {
    $('overline').textContent = 'OVERDRIVE   /   ONLINE';
    $('dialogTitle').textContent = 'Race a friend';
    node('p', parent, '', 'This edition saves solo progress in your browser. The live edition has private races and cloud saves. It opens in a new tab and may be on a different game version.');
    const link = node('a', parent, 'identityLink', 'Open Horizon Live');
    link.href = serviceURL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    node('p', parent, 'detailLive', 'Your local driver stays here. Use the credits button on the main menu to export or import career progress.');
    option('BACK TO SOLO', dismiss, true);
  }
  return {boot:cameraLabel, cameraLabel, panel, room:null, racing:false, connected:false};
})();
