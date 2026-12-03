import { describe, test, expect } from 'vitest'
import { schema } from '../src/schema/index.js'

describe('image node', () => {
    test('can be dragged without being selected first', () => {
        expect(schema.nodes.image.spec.draggable).toBe(true)
    })
})
