{
  const dialog = document.getElementById("demo-dialog");
  const title = document.getElementById("demo-title");
  const picked = document.getElementById("demo-picked");
  const what = document.getElementById("demo-what");
  let opener = null;
  const open = (btn) => {
    opener = btn;
    title.textContent = btn.dataset.title || btn.textContent.trim();
    picked.textContent = btn.dataset.choice ? "You picked: " + btn.dataset.choice : "";
    picked.hidden = !btn.dataset.choice;
    what.textContent = btn.dataset.what || "";
    dialog.showModal();
  };
  document.querySelectorAll("[data-demo]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); open(b); }));
  const form = document.querySelector("form.quote");
  if (form) form.addEventListener("submit", e => {
    e.preventDefault();
    const fake = document.createElement("button");
    fake.dataset.title = "Quote request";
    fake.dataset.what = "On a real site this form would send the details straight to the owner's email or phone. This sample doesn't send anything.";
    open(fake);
  });
  dialog.addEventListener("close", () => { if (opener && opener.isConnected) opener.focus(); });
}
