import { describe, test, expect, beforeAll } from 'vitest'
import { setDocument, MU } from './setup.js'

beforeAll(setDocument)

describe('Dropping into the editor', () => {
    test('reports a change, since a drop edits the document without an input event', async () => {
        MU.setHTML('<p>Hello world</p>')
        const view = MU.activeView()
        const messages = []
        document.querySelector('markup-editor').shadowRoot.firstElementChild.addEventListener('muCallback', event => messages.push(event.message))

        view.dom.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }))
        await new Promise(resolve => setTimeout(resolve, 20))

        expect(messages).toContain('input')
    })
})
