import { describe, test, expect } from 'vitest'
import { EditorState, TextSelection } from 'prosemirror-state'
import { schema } from '../src/schema/index.js'
import { toggleFormatCommand, linkApplies, imageApplies, insertLinkCommand, insertImageCommand } from '../src/markup.js'

const text = (value) => schema.text(value)
const paragraph = schema.nodes.paragraph.create(null, [text('plain words')])
const codeBlock = schema.nodes.code_block.create(null, [text('let x = 1')])

/** A state whose selection runs between positions `from` and `to` of a document made of `blocks`. */
function stateWith(blocks, from, to = from) {
    const doc = schema.nodes.doc.create(null, blocks)
    return EditorState.create({ doc, selection: TextSelection.create(doc, from, to) })
}

const formats = ['B', 'I', 'U', 'CODE', 'DEL', 'SUB', 'SUP']

/**
 * The toolbar enables a button by calling the command with just the state. The answer must be whether the
 * command applies, not the command itself, which is always truthy.
 */
describe('toggleFormatCommand asked only about the state', () => {
    test.each(formats)('%s answers true or false', (format) => {
        const answer = toggleFormatCommand(format)(stateWith([paragraph], 2, 6))
        expect(typeof answer).toBe('boolean')
    })

    test.each(formats)('%s applies to a selection in a paragraph', (format) => {
        expect(toggleFormatCommand(format)(stateWith([paragraph], 2, 6))).toBe(true)
    })

    test.each(formats)('%s does not apply to a selection in a code block', (format) => {
        expect(toggleFormatCommand(format)(stateWith([codeBlock], 2, 6))).toBe(false)
    })

    test.each(formats)('%s does not apply to a caret in a code block', (format) => {
        expect(toggleFormatCommand(format)(stateWith([codeBlock], 3))).toBe(false)
    })

    test('does not dispatch anything', () => {
        const state = stateWith([paragraph], 2, 6)
        toggleFormatCommand('B')(state)
        expect(state.doc.rangeHasMark(2, 6, schema.marks.strong)).toBe(false)
    })
})

describe.each([
    ['link', linkApplies],
    ['image', imageApplies],
])('%s asked only about the state', (_, applies) => {
    test('answers true or false', () => {
        expect(typeof applies(stateWith([paragraph], 2, 6))).toBe('boolean')
    })

    test('applies to a selection in a paragraph', () => {
        expect(applies(stateWith([paragraph], 2, 6))).toBe(true)
    })

    test('applies to a caret in a paragraph', () => {
        expect(applies(stateWith([paragraph], 3))).toBe(true)
    })

    test('does not apply to a selection in a code block', () => {
        expect(applies(stateWith([codeBlock], 2, 6))).toBe(false)
    })

    test('does not apply to a caret in a code block', () => {
        expect(applies(stateWith([codeBlock], 3))).toBe(false)
    })
})

describe('inserting where it does not apply', () => {
    const dispatched = []
    const view = (state) => ({ state, dispatch: (tr) => dispatched.push(tr) })

    test('insertLinkCommand does nothing in a code block', () => {
        const state = stateWith([codeBlock], 3)
        expect(insertLinkCommand('https://example.com')(state, view(state).dispatch, view(state))).toBe(false)
        expect(dispatched).toHaveLength(0)
    })

    test('insertImageCommand does nothing in a code block', () => {
        const state = stateWith([codeBlock], 3)
        expect(insertImageCommand('a.png', 'a')(state, view(state).dispatch, view(state))).toBe(false)
        expect(dispatched).toHaveLength(0)
    })
})
