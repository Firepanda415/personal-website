"""QFlow, OSTI 17290001. Water is cc-pVTZ unless labeled otherwise."""
SCRIPT = {
    "water": [
        "This water molecule has just three atoms.",
        "But in the orbital basis shown here, its electronic structure problem takes 114 qubits.",
        ("QFlow tackles it with twelve qubits at a time.",
         "Q Flow tackles it with twelve qubits at a time."),
        "The trick is deciding which small problems to solve, and what they should share.",
    ],
    "cover": [
        "A double excitation moves two electrons from occupied orbitals into virtual ones.",
        "Here each small problem includes three occupied and three virtual orbitals.",
        "Keep a proposed set only if it covers a new combination of two occupied and two virtual orbitals.",
        "Repeat until every such combination has a home.",
    ],
    "pool": [
        "The sets overlap. Two solvers might try to update the same amplitude.",
        "Sort the sets by orbital energy difference. The first set that can update an amplitude owns it for that cycle.",
        "Each solver reads the shared amplitudes to build its effective Hamiltonian.",
        "It solves its small problem and writes back the amplitudes it owns. Later solvers can use them immediately.",
    ],
    "profile": [
        "Follow the energy during the water simulation.",
        "The first 140 problems start together. With an empty pool, they see only bare interactions.",
        "As results come in, later problems inherit more information and their energies drop.",
        "By the end of the first cycle, the method captures about 95 percent of the reference correlation energy.",
    ],
    "scale": [
        "A larger basis changes the cost.",
        "At the largest water basis tested, one cycle needs over ten thousand active spaces.",
        "Each still takes twelve simulated qubits.",
        ("Across all five bases, the final mean recovers about 97 percent of the CCSD correlation energy.",
         "Across all five bases, the final mean recovers about ninety seven percent of the C C S D correlation energy."),
    ],
    "propane": [
        "For propane, a single cycle involves almost fifty seven thousand small problems.",
        "Together they update more than a million distinct parameters.",
        "By cycle three the average reaches 95 percent of the same kind of reference.",
        "The simulation trades circuit width for many coordinated solves.",
    ],
    "stretch": [
        "But how should we combine thousands of answers?",
        "Stretch the bond in hydrogen fluoride and the energies split into two groups.",
        "Only a few spaces include both key orbitals, so a simple average follows the larger, lower group.",
        "Give more weight to spaces with small external amplitudes. That favors treating the strongest excitations directly.",
        ("The weighted curve stays close to the CCSD reference even as the bond stretches.",
         "The weighted curve stays close to the C C S D reference even as the bond stretches."),
    ],
}
