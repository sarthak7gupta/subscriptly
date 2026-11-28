<script lang="ts">
  import '../styles/dialog.css';

  export let show: boolean = false;
  export let title: string = 'Confirm action';
  export let message: string = 'Are you sure you want to proceed? This cannot be undone.';
  export let confirmLabel: string = 'Delete';
  export let onConfirm: () => void;
  export let onCancel: () => void;

  let dialog: HTMLDialogElement;

  $: if (dialog) {
    if (show && !dialog.open) dialog.showModal();
    else if (!show && dialog.open) dialog.close();
  }
</script>

<dialog
  bind:this={dialog}
  oncancel={(event) => { event.preventDefault(); onCancel(); }}
  role="alertdialog"
  aria-modal="true"
  aria-labelledby="delete-dialog-title"
  aria-describedby="delete-dialog-message"
  class="modal max-w-md open:flex flex-col"
>
  <header class="modal-header">
    <h2 id="delete-dialog-title" class="section-heading">{title}</h2>
  </header>
  <div class="modal-body">
    <p id="delete-dialog-message" class="muted text-sm leading-relaxed">{message}</p>
  </div>
  <footer class="modal-actions">
    <button type="button" onclick={onCancel} class="btn btn-secondary">Cancel</button>
    <button type="button" onclick={onConfirm} class="btn btn-danger">{confirmLabel}</button>
  </footer>
</dialog>
