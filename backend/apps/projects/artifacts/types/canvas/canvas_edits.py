"""`CanvasEdits` — the agent's edits to a board in the new format, checked against the board as it stands: elements
added with ids of their own, each of a type and with the fields its type takes; changes and removals by the ids the
board has. Added elements are placed by cells (`row`, `col`), by `x` and `y`, beside what a note is `about`, or stacked
above the cells. A batch that names what is not there, or gives what a type does not take, is refused with the
sentence that says what to fix."""

from __future__ import annotations

import re
from typing import Any

from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.types.canvas.canvas_board import CanvasBoard
from apps.projects.artifacts.types.canvas.canvas_vocabulary import CanvasVocabulary as Words
from apps.projects.artifacts.types.canvas.elements import CanvasElementType, CanvasElementTypes
from apps.projects.artifacts.types.canvas.board_number import BoardNumber

__all__ = ['CanvasEdits']

ID = re.compile(r'^[A-Za-z0-9_-]+$')
#: Where an added element goes, used to place it and not kept.
PLACING = ('row', 'col', 'in', 'about', 'x', 'y')
CELL = ('row', 'col')


class CanvasEdits:
    def __init__(self, board: CanvasBoard) -> None:
        self._board = board

    def checked(self, batch: Any) -> dict[str, Any]:
        """The batch as it is sent on to be built: only the parts it gives, each checked."""
        if not isinstance(batch, dict) or not set(batch) <= {'add', 'change', 'remove', 'order'}:
            raise ArtifactRefused('Edits to a board are `add`, `change`, `remove` and `order`.')
        add, change, remove = (self._list(batch, key) for key in ('add', 'change', 'remove'))
        order = batch.get('order') or {}
        if not (add or change or remove or order):
            raise ArtifactRefused('Give something to add, change, remove or reorder.')
        for element_id in remove:
            if self._board.type_of(element_id) is None:
                raise ArtifactRefused(f'There is no `{element_id}` on the board to remove.')
        types = {key: element['type'] for key, element in self._board.elements.items() if key not in remove}
        changed = [self._change(each, types) for each in change]
        if len(add) > Words.MAX_ADDED:
            raise ArtifactRefused(f'Add at most {Words.MAX_ADDED} elements at a time.')
        new = self._new_types(add, types)
        every = {**types, **new}
        added = [self._add(each, every, set(new)) for each in add]
        self._all_in_cells(added)
        ordered = self._order(order, every)
        parts = (('remove', remove), ('change', changed), ('add', added), ('order', ordered))
        return {key: value for key, value in parts if value}

    @staticmethod
    def touched(edits: dict[str, Any]) -> set[str]:
        """The ids a batch of checked edits adds, changes or removes."""
        named = [*edits.get('add', []), *edits.get('change', [])]
        order = edits.get('order', {})
        return {str(edit['id']) for edit in named if isinstance(edit, dict) and 'id' in edit} | {
            str(element_id)
            for element_id in [*edits.get('remove', []), *order.get('front', []), *order.get('back', [])]
        }

    @staticmethod
    def _order(order: Any, types: dict[str, str]) -> dict[str, list[str]]:
        """What to bring to the front and send to the back, by ids on the board or added in this batch."""
        if not isinstance(order, dict) or not set(order) <= {'front', 'back'}:
            raise ArtifactRefused('`order` is `front` and `back`, each a list of ids.')
        checked: dict[str, list[str]] = {}
        for end in ('front', 'back'):
            ids = order.get(end) or []
            if not isinstance(ids, list) or not all(isinstance(each, str) for each in ids):
                raise ArtifactRefused(f'`order.{end}` is a list of ids.')
            for element_id in ids:
                if element_id not in types:
                    raise ArtifactRefused(f'There is no `{element_id}` on the board to bring forward or send back.')
            if ids:
                checked[end] = ids
        if set(checked.get('front', [])) & set(checked.get('back', [])):
            raise ArtifactRefused('Put an element in `order.front` or `order.back`, not both.')
        return checked

    @staticmethod
    def _list(batch: dict[str, Any], key: str) -> list[Any]:
        value = batch.get(key) or []
        if not isinstance(value, list):
            raise ArtifactRefused(f'`{key}` is a list.')
        return value

    @staticmethod
    def _new_types(add: list[Any], types: dict[str, str]) -> dict[str, str]:
        new: dict[str, str] = {}
        for each in add:
            if not isinstance(each, dict):
                raise ArtifactRefused('Each element to add is an object with its `id` and `type`.')
            element_id = each.get('id')
            if not isinstance(element_id, str) or not ID.match(element_id) or len(element_id) > Words.MAX_ID:
                raise ArtifactRefused('Give each new element an id of letters, digits, `-` or `_`, such as `api`.')
            if element_id in types or element_id in new:
                raise ArtifactRefused(f'`{element_id}` is already on the board: give the new element another id.')
            if each.get('type') not in CanvasElementTypes.agent_names():
                raise ArtifactRefused(
                    f'`{element_id}`: `type` is one of {", ".join(CanvasElementTypes.agent_names())}.'
                )
            new[element_id] = each['type']
        return new

    def _add(self, each: dict[str, Any], types: dict[str, str], new: set[str]) -> dict[str, Any]:
        element_id, kind = each['id'], CanvasElementTypes.of(each['type'])
        own = {key: value for key, value in each.items() if key not in ('id', 'type', *PLACING) and value is not None}
        checked = kind.checked(element_id, own, is_new=True)
        for end in ('from', 'to'):
            if end in checked:
                self._joinable(element_id, end, checked[end], types)
        placing = {key: each[key] for key in PLACING if each.get(key) is not None}
        self._placing(element_id, kind, placing, types, new)
        return {'id': element_id, 'type': kind.name, **checked, **placing}

    @staticmethod
    def _joinable(element_id: str, end: str, target: str, types: dict[str, str]) -> None:
        kind = CanvasElementTypes.of(types.get(target))
        if kind is None or not kind.is_joinable:
            raise ArtifactRefused(
                f'`{element_id}`: `{end}` is the id of a shape, text or note it joins, on the board or added now.'
            )

    @staticmethod
    def _placing(
        element_id: str, kind: CanvasElementType, placing: dict[str, Any], types: dict[str, str], new: set[str]
    ) -> None:
        if placing and not kind.is_placed:
            raise ArtifactRefused(f'`{element_id}`: an {kind.name} follows what it joins; give it no place.')
        group = placing.get('in')
        if group is not None and (group not in new or not CanvasElementTypes.of(types[group]).holds):
            raise ArtifactRefused(f'`{element_id}`: `in` is the id of a container added now.')
        if group is not None and 'row' not in placing and 'about' not in placing:
            raise ArtifactRefused(
                f'`{element_id}`: a container is drawn round the cells of what is in it; give it a `row` and `col`.'
            )
        if kind.holds and (group is not None or any(key in placing for key in (*CELL, 'x', 'y'))):
            raise ArtifactRefused(
                f'`{element_id}`: a container is sized round what is placed `in` it; give it no place of its own.'
            )
        if ('x' in placing) != ('y' in placing):
            raise ArtifactRefused(f'`{element_id}`: give both `x` and `y`, or neither to have it placed.')
        for key in ('x', 'y'):
            if key in placing and not BoardNumber.is_one(placing[key]):
                raise ArtifactRefused(f'`{element_id}`: `{key}` is a number of pixels.')
        given = [key for key in CELL if key in placing]
        if len(given) == 1:
            raise ArtifactRefused(f'`{element_id}`: give both `row` and `col`.')
        if given and 'x' in placing:
            raise ArtifactRefused(f'`{element_id}`: place it by `row` and `col` or by `x` and `y`, not both.')
        for key in given:
            value = placing[key]
            if not isinstance(value, int) or isinstance(value, bool) or not 0 <= value < Words.MAX_CELLS:
                raise ArtifactRefused(f'`{element_id}`: `{key}` is a whole number from 0 to {Words.MAX_CELLS - 1}.')
        about = placing.get('about')
        if about is not None:
            target = CanvasElementTypes.of(types.get(about))
            if kind.name != 'note' or target is None or not target.is_joinable:
                raise ArtifactRefused(
                    f'`{element_id}`: `about` is for a note: the id of what it remarks on, on the board or added now.'
                )

    @staticmethod
    def _all_in_cells(added: list[dict[str, Any]]) -> None:
        """A batch places its boxes by cells all together or not at all. Words, notes beside what they remark on,
        containers and arrows are placed their own ways."""
        if not any('row' in each for each in added):
            return
        for each in added:
            is_box = each['type'] == 'shape' or (each['type'] == 'note' and 'about' not in each)
            if is_box and 'row' not in each and 'x' not in each:
                raise ArtifactRefused(
                    f'`{each["id"]}`: give every shape and note of the batch a `row` and `col`, or none.'
                )

    def _change(self, each: Any, types: dict[str, str]) -> dict[str, Any]:
        if not isinstance(each, dict) or each.get('id') not in types:
            name = each.get('id') if isinstance(each, dict) else each
            raise ArtifactRefused(f'There is no `{name}` on the board to change.')
        element_id = each['id']
        kind = CanvasElementTypes.of(types[element_id])
        moved = {key: each[key] for key in ('x', 'y') if each.get(key) is not None}
        own = {key: value for key, value in each.items() if key not in ('id', 'x', 'y') and value is not None}
        if 'type' in own:
            raise ArtifactRefused(f'`{element_id}`: an element keeps its type; remove it and add another instead.')
        if not own and not moved:
            raise ArtifactRefused(f'`{element_id}`: say what changes.')
        if moved and (not kind.is_placed or len(moved) == 1 or not all(map(BoardNumber.is_one, moved.values()))):
            raise ArtifactRefused(f'`{element_id}`: move it with both `x` and `y`, as numbers of pixels.')
        checked = kind.checked(element_id, own, is_new=False)
        for end in ('from', 'to'):
            if end in checked:
                self._joinable(element_id, end, checked[end], types)
        return {'id': element_id, **checked, **moved}
