const select = document.querySelector('select')
const panels = [...document.querySelectorAll('article')]

function show(index) {
  select.selectedIndex = index
  panels.forEach((panel, i) => {
    panel.hidden = index !== i
    panel.querySelector('.answer').hidden = true
    panel.querySelectorAll('.card').forEach(card => card.classList.remove('chosen'))
  })
}

show(0)
select.onchange = () => show(select.selectedIndex)

panels.forEach((panel, index) => {
  const answer = panel.querySelector('.answer')
  const title = answer.querySelector('h2')
  const cards = panel.querySelectorAll('.card')
  panel.querySelectorAll('[data-pick]').forEach(button => {
    button.onclick = () => {
      const picked = Number(button.dataset.pick)
      cards.forEach((card, i) => card.classList.toggle('chosen', i === picked))
      const a = Number(title.dataset.a)
      const b = Number(title.dataset.b)
      const verdict = a === b ? 'The scores are tied.' : (a > b ? 'A' : 'B') + ' met more checks.'
      title.textContent = 'You chose ' + (picked ? 'B' : 'A') + '. ' + verdict
      answer.hidden = false
      title.focus({ preventScroll: true })
      answer.scrollIntoView({ block: 'start' })
    }
  })
  panel.querySelector('.retry').onclick = () => {
    show(index)
    panel.querySelector('button').focus()
  }
  panel.querySelector('.next').onclick = () => {
    show((index + 1) % panels.length)
    document.querySelector('h1').focus()
  }
})
