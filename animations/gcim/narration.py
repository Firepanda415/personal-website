"""ADAPT-GCIM, arXiv:2312.07691v3, Figs. 1, 3, 4 and Table III."""
SCRIPT = {
    "stretch": [
        "Pull six hydrogen atoms apart, and several electron configurations compete for the lowest energy.",
        "A common strategy builds a circuit one rotation at a time.",
        "Each new rotation can send the optimizer back through all the earlier angles.",
        "Could we keep the angles fixed and still improve the energy?",
    ],
    "span": [
        "Take the paper's simpler example, two electrons and two rotations.",
        "A single circuit applies both rotations in sequence.",
        "Instead, keep the reference, each rotation on its own, and the pair together.",
        "We can now vary the weights of four states independently before normalization.",
    ],
    "solve": [
        "How do we choose the weights?",
        "Measure the Hamiltonian between pairs of states.",
        "The states can overlap, so measure those overlaps too.",
        "Solve the generalized eigenvalue problem. The lowest eigenvalue gives the best energy in this span.",
    ],
    "select": [
        "Keeping every possible product would double the list with each new rotation.",
        ("ADAPT-GCiM uses an energy gradient to choose the next rotation on a surrogate state.",
         "Adapt G C I M uses an energy gradient to choose the next rotation on a surrogate state."),
        "Apply it to the reference and to the accumulated product. Keep the angle fixed.",
        "This adds at most two states per step. The matrices still grow quadratically in the number of states.",
    ],
    "race": [
        "Now return to the six hydrogens, five angstroms apart.",
        "At first, the optimized circuit lowers the error faster.",
        "Then the fixed-angle method drops sharply. At step 37 its error is below a ten-millionth of a hartree.",
        "The optimized method takes 84 steps to reach roughly a millionth of a hartree.",
    ],
    "limits": [
        "That ordering changes with the molecule.",
        "For lithium hydride, the optimized approach uses fewer adaptive steps.",
        "But count the inner optimization rounds for stretched hydrogen. There are over eleven thousand.",
        "The fixed-angle method removes that loop. The price is measuring pairs of states.",
    ],
}
