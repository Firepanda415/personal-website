# Sources and calculations for the films

Page references use the page printed on the linked article or manuscript. The opening illustrations, molecular views and schematic circuits are drawn for explanation. The cases and numbers below identify where the films use measured or simulated results.

## NWQLib

The film follows [the quickstart at 1.0.6.post1](https://github.com/pnnl/NWQLib/blob/c2a8a3e8f214bfba0c7ab06f454e397eeea08337/docs/quickstart.md) and [the workflow at the same revision](https://github.com/pnnl/NWQLib/blob/c2a8a3e8f214bfba0c7ab06f454e397eeea08337/docs/how_it_works.md).

- **Question and address.** “Solve linear dynamics” supplies the two-component initial vector, the matrix, the final time and the default LCHS plan. The trajectory is computed locally with SciPy. The 204 branches need 256 slots, giving eight address qubits and one system qubit.
- **Estimate.** “See the cost before running” gives an exact logical width of nine and an estimate of 133,516 CX gates before routing and optimization. The operation count is unavailable. The moving control and target pairs illustrate the type of operation.
- **Check and refine.** The displayed solution components come from “Check the answer” and “Change the approximation”. The scene recomputes the Euclidean distances from the printed real components to the SciPy reference. The default solve used Aer. The 396-node sum was evaluated classically. Its ten-qubit width refers to the corresponding planned dense circuit.
- **Record.** “How the objects connect” distinguishes resuming a saved Run from reloading a completed Result. This film uses published example outputs. It makes no new timing or hardware measurements.

## Hybrid LCHS

[Das et al., Quantum Science and Technology 11, 045046](https://iopscience.iop.org/article/10.1088/2058-9565/aea2c6/pdf) includes a cover page before page 1.

- **Decay and phase.** The introduction illustrates the heat equation with decaying sine modes on a unit interval with zero endpoints. For the scalar example the 96 arrows sample equally spaced quantiles of a standard Cauchy distribution. Its continuous characteristic function is exp(−|t|). The sample mean and the continuous limit are drawn separately. This illustrative weight differs from the benchmark kernel.
- **Mode and preparation.** Equation 1 on p. 3 and Fig. 1 on p. 6 specify the oscillator matrix element. The wavefunctions use the finite squeezed-Fock expansion with the published parameters from Table 2 on p. 8. Figure 5 on p. 23 and Table 4 on p. 27 describe the state preparation and four-point benchmarks. The seed synthesis costs exclude squeezing. The coefficient plot uses the stored [CV-DV-LCHS](https://github.com/Firepanda415/CV-DV-LCHS) data. Refresh with `python lchs/extract_data.py /path/to/CV-DV-LCHS`.
- **Trade and scope.** Tables 7–8 on pp. 32–33 give the prescribed digital sizing and measured circuit-simulation comparisons. Expected attempts equal one divided by the success probability for the benchmark input. The ten comparisons refer to that sizing and those inputs.

## Parallel QFlow

[Bauman et al., Journal of Physical Chemistry Letters 17, 11320–11328](https://doi.org/10.1021/acs.jpclett.6c02025). The film uses page numbers from the [DOE manuscript](https://www.osti.gov/servlets/purl/17290001). The published abstract confirms the HF case and ensemble weighting.

- **Water, coverage and pool.** Equations 5–8 on p. 2, Fig. 1 on p. 3 and pp. 4–5 explain the coupled active spaces, assignment of shared excitations and simulated solves. The small sampling example uses four occupied and five virtual orbitals. Choosing two from each gives 6 × 10 = 60 pairs of pairs. Its seed serves the illustration alone.
- **Profile, scale and propane.** Table 1 and Fig. 3 on pp. 5–6 give the five water bases and the energy profile. The opening 140 simultaneous solves begin with an empty pool. The first-cycle recovery is distinct from the fifth-cycle mean. Figure 4 and the text on p. 7 give the three-cycle propane result.
- **Stretch.** Figure 5 on p. 8 shows the two groups of active-space energies for stretched HF. Equations 9–12 on pp. 8–9 define weights proportional to exp(−15 ‖T_ext(i)‖ / ‖T‖). The simple mean overrepresents spaces missing one or both frontier orbitals. Each energy curve uses five cycles.
- The plotted water and HF lines are approximate traces of Figs. 3 and 5. To extract them from the original embedded plots, install Poppler's `pdfimages` and run `python qflow/extract_data.py /path/to/17290001.pdf`. Sample positions along dashed lines are interpolated. The reported percentages and counts come from the manuscript text and table.

## Coupled cluster downfolding

[Bauman et al., Physical Review Research 8, 013072](https://harvest.aps.org/v2/journals/articles/10.1103/b1t6-ln6v/fulltext).

- **Benzene and bare space.** Tables II–III on p. 6 specify 264 spatial orbitals and the correlation energies. The prose on the same page says cc-pVDZ in the sentence about 3%. The table labels the row cc-pVTZ. Subtracting the tabulated RHF energy from CCSD(T) gives −231.8058 − (−230.7785) = −1.0273 hartree for cc-pVTZ, consistent with the −1.027 reference in Table III. The film follows this row.
- **Transform.** Equation 1 on p. 3 and Eq. A4 on p. 9 give the projected Hamiltonian and the truncated transformation. The six gold points stand for active spatial orbitals. Their links illustrate the effect of the transformation.
- **Device and porphyrin.** Table I on p. 5 gives H1-1 gate counts. Section IV on pp. 6–8 gives the measurement groups, circuit preparation and shots. The film subtracts the CCSD(T) targets from the H1-1 entries in Table V on p. 7. Whiskers show one reported standard error. Figure 4 on p. 8 shows both hardware fits. For porphyrin, 59 groups × 3 noise settings × 1,024 shots = 181,248 shots.
- **Recovery.** The percentages are the magnitudes of the rounded Table III correlation energies divided by their full-space CCSD(T) magnitudes. Bare and downfolded runs use different solvers. The hardware values include zero-noise extrapolation.

## ADAPT-GCiM

[Zheng et al., npj Quantum Information 10, 127](https://www.osti.gov/servlets/purl/2560288).

- **Stretch, span, solve and select.** Figure 1 on p. 2 and Eqs. 1–2 on p. 3 give the two-rotation example. Figures 2–3 on pp. 3–4 explain the full product count, surrogate-state selection and generalized eigenvalue problem. The candidate bar heights are schematic.
- **Convergence and limits.** Figure 4 on p. 5 and Table 3 on p. 6 describe the simulations. The [QuGCM](https://github.com/pnnl/QuGCM) archives continue past the tabulated iterations. The plotted series end at the reported steps 37 and 84 for H₆ at 5 Å. The iteration counts have different terminal errors. Optimization rounds are a separate quantity. Refresh with `python gcim/extract_data.py /path/to/QuGCM`.

## Quantum DeepONet

[Xiao et al., Quantum 9, 1761](https://quantum-journal.org/papers/q-2025-06-04-1761/pdf/).

- **Area and operator.** Section 3.2 on p. 13 supplies the antiderivative task. The illustration uses sine functions with analytic integrals. The network schematic follows Fig. 3 on p. 9.
- **Rotate and read out.** The gate order follows Fig. 1 and §2.1.3 on pp. 4–5. The four real amplitudes and six angles illustrate the calculation. The bars show actual rotations of the normalized example vector. Equation 1 on p. 6 gives the joint probabilities (yⱼ ± 1/2)² / 4. Sections 2.2 and 2.4 on pp. 7–10 describe classical activation and training.
- **Tests and noise.** Table 3 on p. 12 distinguishes ideal simulation from the conventional DeepONet comparison. The sampling curve illustrates the inverse-square-root dependence in Eq. 6 on p. 16. Section 4.3.2 and Fig. 8 on pp. 20–22 explain why discarding non-unary shots helps.

## Bayesian error mitigation

[Zheng et al., ACM Transactions on Quantum Computing 4, Article 11](https://doi.org/10.1145/3563397). Page numbers refer to the [DOE manuscript](https://www.osti.gov/servlets/purl/1975101). The numbers were also checked against [arXiv v6](https://arxiv.org/pdf/2010.09188v6).

- **Search and bias.** Table 3 on p. 15 gives the raw probability of 11 at hour zero. For an equal input split, Eqs. 1–2 on p. 3 give (1 − m₀ + m₁) / 2. The animation varies two illustrative rates together to show the ambiguity.
- **Inference.** Equation 12 on p. 8 and Algorithm 1 on p. 9 specify the density ratio. This shot uses the separate ibm_perth tutorial, qubit 1, with 40,000 prior draws and a 900-point subsample for display. Refresh with `python bayesian/extract_data.py /path/to/Bayesian-Error-Characterization-and-Mitigation` using the [tutorial repository](https://github.com/QCOL-LU/Bayesian-Error-Characterization-and-Mitigation).
- **Filter and result.** Figure 4 and Table 1 on p. 11 give the ibmqx2 calibration and mean readout probabilities. The scene forms the tensor product for qubits 1 and 2, then shows the constrained fit of Eq. 3 on p. 3. Table 3 on p. 15 supplies the hour-zero comparison.
- **Gates.** Figure 10 on p. 17 gives the 200-X test. The illustrative probability of an odd number of independent errors after n gates is (1 − (1 − 2p)ⁿ) / 2 with p = 0.005. Table 7 on p. 19 and Fig. 14 on p. 20 show the changed estimate and sensitivity to gate error.
