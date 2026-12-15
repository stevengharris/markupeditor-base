import { describe, test, expect } from 'vitest'
import { DOMParser as PMDOMParser } from 'prosemirror-model'
import { EditorState, TextSelection } from 'prosemirror-state'
import { schema } from '../src/schema/index.js'
import { linkActive } from '../src/markup.js'

/** A state for `html` with the selection between the text offsets `from` and `to` of the first paragraph. */
function stateIn(html, from, to = from) {
    const dom = document.createElement('div')
    dom.innerHTML = html
    const doc = PMDOMParser.fromSchema(schema).parse(dom)
    return EditorState.create({ doc, schema, selection: TextSelection.create(doc, from + 1, to + 1) })
}

const TWO_LINKS = '<p><a href="https://foo.com">foo</a> and <a href="https://bar.com">bar</a></p>'

describe('the link button is active only when the whole selection is one link', () => {
    test('a range inside one link is active', () => {
        expect(linkActive(stateIn(TWO_LINKS, 0, 3))).toBe(true)
    })

    test('a caret inside a link is active', () => {
        expect(linkActive(stateIn(TWO_LINKS, 2))).toBe(true)
    })

    test('a range across two links is not active', () => {
        expect(linkActive(stateIn(TWO_LINKS, 1, 10))).toBe(false)
    })

    test('a range from plain text into a link is not active', () => {
        expect(linkActive(stateIn(TWO_LINKS, 4, 9))).toBe(false)
    })

    test('a range in plain text is not active', () => {
        expect(linkActive(stateIn('<p>plain text</p>', 1, 5))).toBe(false)
    })
})
