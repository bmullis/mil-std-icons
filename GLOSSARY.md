# MIL-STD Icons

Tactical symbology domain covering MIL-STD-2525D/E and APP-6D/E symbol identification, visual composition, Cursor on Target translation, and operational display palettes.

## Language

### Identification & Classification

**SIDC**:
A 20-digit Symbol Identification Code defined by MIL-STD-2525D/E and APP-6D/E that uniquely identifies a **Tactical Symbol** by its **Context**, **Standard Identity**, **Symbol Set**, **Status**, **HQ/Task Force/Dummy**, **Amplifier**, **Entity Code**, and **Modifiers**.
_Avoid_: Icon ID, symbol string, 2525C code

**Context**:
The operational reality of a **Tactical Symbol**—Reality, Exercise, or Simulation—that distinguishes live entities from training or simulated ones.
_Avoid_: Mode, environment

**Standard Identity**:
The affiliation classification of a tracked entity—Friend, Hostile, Neutral, Unknown, Assumed Friend, Suspect, or Pending, including Exercise, Joker, and Faker variants when combined with **Context**.
_Avoid_: Affiliation alone (when omitting pending/assumed/exercise distinctions), allegiance, faction

**Symbol Set**:
The top-level domain category in a **SIDC** (such as Air `01`, Land Unit `10`, or Sea Surface `30`) that scopes the valid **Frame** geometry and **Entity Code** catalog.
_Avoid_: Category, icon pack, layer

**Entity Code**:
The 6-digit code within a **Symbol Set** (composed of entity, entity type, and entity subtype) that identifies the specific military unit, equipment, installation, or platform depicted by the **Main Icon**.
_Avoid_: Function ID, icon name

**Status**:
The operational condition of a **Tactical Symbol**—such as Present, Planned/Anticipated, Fully Capable, Damaged, Destroyed, or Full to Capacity—depicted through **Frame** line style or an operational condition bar.
_Avoid_: State, health

**HQ/Task Force/Dummy**:
The command-role and deception classification of a unit—Headquarters, Task Force, Feint/Dummy, or valid combinations thereof—depicted by dedicated graphical marks attached to the **Frame**.
_Avoid_: Command badge, unit flag

### Visual Anatomy

**Tactical Symbol**:
A standardized graphical mark composed of a **Frame**, **Main Icon**, optional **Modifiers**, **Status** indicator, **HQ/Task Force/Dummy** marks, and **Amplifiers** representing a military entity or operational event on a map or display.
_Avoid_: Map pin, sprite, glyph

**Frame**:
The outer geometric boundary and fill of a **Tactical Symbol** whose shape and color encode **Standard Identity**, **Symbol Set** battle dimension, and **Status**.
_Avoid_: Border, outline, container

**Main Icon**:
The central graphical figure inside a **Frame** representing the entity identified by an **Entity Code**.
_Avoid_: Inner icon, glyph, pictogram

**Modifier**:
A secondary graphical mark placed in Sector 1 (above) or Sector 2 (below) of the **Main Icon** inside the **Frame** to specify capabilities, roles, or platform characteristics.
_Avoid_: Sub-icon, decorator, badge

**Amplifier**:
An exterior graphical or textual indicator placed outside the **Frame**—such as echelon size, mobility, towed array, or leadership indicator—that provides operational context about the entity.
_Avoid_: Annotation, overlay, label

**Fallback Symbol**:
A valid **Tactical Symbol** rendered with its accurate **Frame**, **Status**, **HQ/Task Force/Dummy**, and **Amplifiers** when the specific **Main Icon** for its **Entity Code** is not yet available.
_Avoid_: Error icon, missing icon, broken symbol

### CoT Integration & Presentation

**CoT Type**:
A hyphen-delimited Cursor on Target event classification string (such as `a-f-G-U-C-I` for a friendly infantry unit or `b-a-o-tbl` for an alert) used by TAK systems to classify both military atom entities and non-atom tactical events.
_Avoid_: Event code, TAK type

**Tactical Marker**:
A standardized non-atom graphical symbol representing operational events or map points—such as emergency alerts, waypoints, checkpoints, or pins—that originates from a non-atom **CoT Type** outside MIL-STD-2525D/E entity tables.
_Avoid_: Custom pin, non-MIL icon

**Theme**:
A named visual palette and contrast profile—Standard MIL-STD, Low-Light TOC, High-Contrast, or Monochrome—defining the fill, stroke, and contrast colors applied to a **Tactical Symbol** or **Tactical Marker** across lighting conditions.
_Avoid_: Skin, color scheme, dark mode
