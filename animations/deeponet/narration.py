"""Quantum DeepONet, arXiv:2409.15683v2. Examples are separated from test errors."""
SCRIPT = {
    "area": [
        "Slide a marker along this curve and add up the signed area to its left.",
        "Above the axis the total rises. Below it the total falls.",
        "Change the input curve, and the entire answer changes.",
        "Can a network learn this rule well enough to handle a new function?",
    ],
    "operator": [
        ("DeepONet splits the question in two.", "Deep O Net splits the question in two."),
        "The branch network samples the input function at fixed sensors.",
        "The trunk network takes the location where we want the answer.",
        "Multiply matching outputs, add them up, then add a bias. That gives one predicted value.",
    ],
    "rotate": [
        "Inside the quantum version, the network learns rotation angles on a classical computer.",
        "At evaluation time, one excitation across four qubits can carry four amplitudes.",
        "Each beam splitter gate mixes two neighboring amplitudes.",
        "Six rotations implement this four by four orthogonal layer. Watch the signs as well as the sizes.",
    ],
    "readout": [
        "Counts alone hide the signs, because squaring a negative amplitude makes it positive.",
        "Interfere the output with a known reference using an extra qubit.",
        "For each position, compare the two joint probabilities. Their difference reveals the sign.",
        "The bias and nonlinear activation are applied classically before the next layer.",
    ],
    "tests": [
        "In ideal simulation, the circuits reproduce the test errors of the trained orthogonal networks.",
        "On the antiderivative, the relative error stays below one percent for both input smoothness settings.",
        "For advection and Burgers' equation, a conventional network with a similar parameter count does slightly better.",
    ],
    "noise": [
        "What changes when we sample a circuit?",
        "In the antiderivative test, quadrupling the number of shots roughly halves the sampling error.",
        "Gate noise is different. Some shots no longer contain exactly one excitation in the data register.",
        "Discarding those shots helps, but errors that stay inside the valid set can still pass through.",
    ],
}
