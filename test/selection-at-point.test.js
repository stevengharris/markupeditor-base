import { describe, test, expect } from 'vitest'
import { EditorState, TextSelection } from 'prosemirror-state'
import { schema } from '../src/schema/index.js'
import { selectionPosAtPoint, moveSelectionToPoint } from '../src/markup.js'

const n = schema.nodes
const doc = n.doc.create(null, [n.paragraph.create(null, [schema.text('hello world')])])
const twoParagraphs = n.doc.create(null, [
    n.paragraph.create(null, [schema.text('one')]),
    n.paragraph.create(null, [schema.text('two')])
])

/** A view stand-in: `posAtCoords` answers `hit`, and `dispatch` records transactions. */
function stubView(hit, startDoc = doc) {
    const dispatched = []
    return {
        state: EditorState.create({ doc: startDoc, selection: TextSelection.create(startDoc, 1) }),
        posAtCoords: (coords) => { stubView.lastCoords = coords; return hit },
        dom: { getBoundingClientRect: () => ({ top: 0, bottom: 100, left: 0, right: 300 }) },
        dispatch: (tr) => dispatched.push(tr),
        dispatched
    }
}

describe('selectionPosAtPoint', () => {
    test('returns the document position under the point', () => {
        const view = stubView({ pos: 4, inside: 1 })
        expect(selectionPosAtPoint(view, 10, 20)).toBe(4)
        expect(stubView.lastCoords).toEqual({ left: 10, top: 20 })
    })

    test('returns null when the point is outside the document', () => {
        expect(selectionPosAtPoint(stubView(null), 10, 20)).toBeNull()
    })
})

describe('moveSelectionToPoint', () => {
    test('puts a caret at the position under the point and returns true', () => {
        const view = stubView({ pos: 4, inside: 1 })
        expect(moveSelectionToPoint(view, 10, 20)).toBe(true)
        expect(view.dispatched.length).toBe(1)
        const selection = view.dispatched[0].selection
        expect(selection.from).toBe(4)
        expect(selection.empty).toBe(true)
    })

    test('leaves the selection alone and returns false when nothing is under the point', () => {
        const view = stubView(null)
        expect(moveSelectionToPoint(view, 10, -20)).toBe(false)
        expect(view.dispatched.length).toBe(0)
    })

    test('a position between blocks becomes a caret inside inline content', () => {
        // Position 5 is the boundary between the two paragraphs, where no inline content exists.
        const view = stubView({ pos: 5, inside: -1 }, twoParagraphs)
        expect(moveSelectionToPoint(view, 10, 20)).toBe(true)
        const selection = view.dispatched[0].selection
        expect(selection.empty).toBe(true)
        expect(selection.$from.parent.inlineContent).toBe(true)
    })

    test('a point below the document puts the caret at the end, such as in an empty document', () => {
        const view = stubView(null, twoParagraphs)
        expect(moveSelectionToPoint(view, 10, 500)).toBe(true)
        const selection = view.dispatched[0].selection
        expect(selection.empty).toBe(true)
        expect(selection.from).toBe(twoParagraphs.content.size - 1)
    })
})
