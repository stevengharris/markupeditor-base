import { describe, test, expect } from 'vitest'
import { DOMParser as PMDOMParser } from 'prosemirror-model'
import { EditorState, NodeSelection } from 'prosemirror-state'
import { EditorView } from 'prosemirror-view'
import { schema } from '../src/schema/index.js'
import { modifyImageCommand } from '../src/markup.js'

describe('Modifying an image', () => {

    test('changes its attributes and reports a change', () => {
        const dom = document.createElement('div')
        dom.innerHTML = '<p>Above <img src="old.png" alt="Old"></p>'
        const doc = PMDOMParser.fromSchema(schema).parse(dom)
        // The editor element is the first child of the shadow root, as in the web component.
        const host = document.body.appendChild(document.createElement('div'))
        const editor = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'))
        const state = EditorState.create({ doc, schema, selection: NodeSelection.create(doc, 7) })
        const view = new EditorView(editor, { state })
        const messages = []
        editor.addEventListener('muCallback', event => messages.push(event.message))

        modifyImageCommand('new.png', 'New')(view.state, view.dispatch, view)

        expect(view.state.doc.nodeAt(7).attrs).toMatchObject({ src: 'new.png', alt: 'New' })
        expect(messages).toContain('input')
        view.destroy()
        host.remove()
    })
})
