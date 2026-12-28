"""Benzene close-up and hardware results from Phys. Rev. Research 8, 013072."""
SCRIPT = {
    "benzene": [
        "How much of benzene can you keep in six orbitals?",
        "In the basis used here, the calculation starts with 264 spatial orbitals.",
        "Keep just six, with six active electrons, and the problem fits on twelve qubits.",
        "But what happens to the influence of the other orbitals?",
    ],
    "bare": [
        "Electrons adjust their motion in response to one another. That lowers the energy.",
        "The full coupled cluster calculation gives us a reference for this correlation energy.",
        "Run the same method in the bare active space and you recover only three percent.",
        "Solving that small problem more precisely cannot restore the interactions we left out.",
    ],
    "transform": [
        "Downfolding changes the order of operations.",
        "First, a classical calculation estimates excitations that reach outside the active space.",
        "Use those amplitudes to transform the Hamiltonian, then project it onto the six orbitals.",
        "The transformation is truncated in practice, so the resulting interactions are approximate.",
    ],
    "device": [
        "The team optimizes the circuit parameters classically for the effective Hamiltonian.",
        ("On the H1-1 device, they measure 39 of the 116 groups of terms for benzene.",
         "On the H one one device, they measure thirty nine of the one hundred and sixteen groups of terms for benzene."),
        "They also insert extra gates to amplify noise, then extrapolate back to zero noise.",
        "This moves the energy estimate closer to the full coupled cluster target.",
    ],
    "porphyrin": [
        "The second molecule, free-base porphyrin, starts with 406 orbitals.",
        "The team measures 59 groups at each of three noise settings.",
        "At 1,024 shots per circuit, that adds up to more than 180,000 shots.",
        "After extrapolation, the energy is still about seventy millihartree above the target.",
    ],
    "recover": [
        "Now compare the sizes of the recovered correlation energies.",
        "For benzene the hardware estimate after extrapolation reaches about 98 percent of the reference.",
        "For free-base porphyrin, the bare space gives less than one percent. Downfolding again reaches about 98 percent.",
        "The active space stayed small. What changed was the information carried into it.",
    ],
}
