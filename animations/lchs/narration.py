"""The scalar opening is an illustration. Circuit results are from Tables 4, 7 and 8."""
SCRIPT = {
    "decay": [
        "Watch the bright spot on this rod.",
        "As heat spreads toward the cold ends, the temperature profile flattens and its length as a vector shrinks.",
        "A unitary evolution can rotate a vector, but it preserves its length.",
        "How can rotations produce decay?",
    ],
    "phase": [
        "Start a collection of arrows pointing in the same direction.",
        "Let each one rotate at a different speed. Their sideways components cancel in pairs.",
        "Even though each arrow keeps its length, their average moves toward the center.",
        ("With a suitable continuous weight, this gives exponential decay. That is the scalar idea behind LCHS.",
         "With a suitable continuous weight, this gives exponential decay. That is the scalar idea behind L C H S."),
    ],
    "mode": [
        "For a whole system, each branch evolves under its own Hamiltonian.",
        "A digital circuit labels a finite set of branches with extra qubits.",
        "Here the position of one oscillator supplies the continuous label instead.",
        "Preparing one wavefunction and projecting onto another sets the weight for each position.",
    ],
    "prepare": [
        "The practical question is how to prepare that oscillator with finite resources.",
        ("The authors build the state from 32 squeezed Fock components.",
         "The authors build the state from thirty two squeezed Fock components."),
        ("They use 31 Jaynes–Cummings pulses and 31 qubit rotations to synthesize the seed.",
         "They use thirty one Jaynes Cummings pulses and thirty one qubit rotations to synthesize the seed."),
        "After the joint evolution, undo the final squeezing and keep only the vacuum outcome.",
    ],
    "trade": [
        "Look at the four point heat problem with both ends fixed at zero.",
        "For the digital baseline sized by the paper's rule, the fixed-scale map error is nearly thirteen percent.",
        "The hybrid simulation brings that below one percent.",
        "But fewer attempts succeed. For this input it takes about ten tries on average, up from four.",
    ],
    "scope": [
        "The same tradeoff appears in all ten circuit simulations.",
        "The hybrid map is closer to the target, but the digital circuit succeeds more often.",
        "And parameters chosen in one dimension do not transfer perfectly.",
        "On a four by four grid, the hybrid error rises to seven point four percent.",
    ],
}
