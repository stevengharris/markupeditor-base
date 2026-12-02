import { describe, test, expect } from 'vitest'
import { EditorState, TextSelection } from 'prosemirror-state'
import { schema } from '../src/schema/index.js'
import { commandEnabledStates } from '../src/markup.js'

const n = schema.nodes
const text = (value) => schema.text(value)
const paragraph = () => n.paragraph.create(null, [text('plain words')])
const codeBlock = () => n.code_block.create(null, [text('let x = 1')])
const quoted = () => n.blockquote.create(null, [paragraph()])
const bulleted = () => n.bullet_list.create(null, [n.list_item.create(null, [paragraph()])])

/** The enabled states with the caret at `pos` in a document made of `blocks`. */
function enabledIn(blocks, pos) {
    const doc = n.doc.create(null, blocks)
    return commandEnabledStates(EditorState.create({ doc, selection: TextSelection.create(doc, pos) }))
}

describe('commandEnabledStates', () => {
    test('answers a boolean for every command', () => {
        const enabled = enabledIn([paragraph()], 3)
        expect(Object.keys(enabled).length).toBeGreaterThan(20)
        for (const [name, value] of Object.entries(enabled)) expect(typeof value, name).toBe('boolean')
    })

    test('names the commands a menu offers', () => {
        const names = Object.keys(enabledIn([paragraph()], 3))
        for (const name of ['undo', 'redo', 'bold', 'italic', 'underline', 'code', 'strikethrough', 'subscript',
            'superscript', 'link', 'image', 'hrule', 'bullet', 'number', 'indent', 'outdent', 'p', 'h1', 'h6', 'pre',
            'tableCreate', 'tableEdit', 'tableHeader']) {
            expect(names, name).toContain(name)
        }
    })

    test('in a paragraph, marks, link and image apply but outdent and table editing do not', () => {
        const enabled = enabledIn([paragraph()], 3)
        for (const name of ['bold', 'italic', 'code', 'link', 'image', 'indent', 'bullet', 'tableCreate']) {
            expect(enabled[name], name).toBe(true)
        }
        for (const name of ['outdent', 'tableEdit', 'tableHeader']) expect(enabled[name], name).toBe(false)
    })

    test('in a code block, marks, link and image do not apply', () => {
        const enabled = enabledIn([codeBlock()], 3)
        for (const name of ['bold', 'italic', 'underline', 'code', 'strikethrough', 'subscript', 'superscript', 'link', 'image']) {
            expect(enabled[name], name).toBe(false)
        }
    })

    test('outdent applies once the text is indented', () => {
        expect(enabledIn([quoted()], 4).outdent).toBe(true)
    })

    test('does not dispatch or change the state', () => {
        const doc = n.doc.create(null, [bulleted()])
        const state = EditorState.create({ doc, selection: TextSelection.create(doc, 5) })
        commandEnabledStates(state)
        expect(state.doc.eq(doc)).toBe(true)
    })
})
