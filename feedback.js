// Sends the feedback form to our server and shows the result on the page.
const form = document.getElementById('feedback')
const status = document.getElementById('status')
const button = form.querySelector('button')

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form))
  if (!data.message.trim()) {
    status.textContent = 'Please write a message first.'
    form.message.focus()
    return
  }
  button.disabled = true
  status.textContent = ''
  let problem = "The message wasn't sent. Check your connection and try again."
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(20000),
    })
    if (response.ok) {
      const sent = document.getElementById('sent')
      form.hidden = true
      form.style.display = 'none'
      sent.hidden = false
      sent.focus()
      return
    }
    problem = response.status === 429
      ? 'Too many messages from your network. Please try again in an hour.'
      : "The message wasn't sent. Please try again later or use GitHub below."
  } catch { /* the text for a lost connection is already set */ }
  status.textContent = problem
  button.disabled = false
})
