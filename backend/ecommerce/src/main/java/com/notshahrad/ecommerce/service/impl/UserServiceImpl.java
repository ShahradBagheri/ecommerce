package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.repository.UserRepository;
import com.notshahrad.ecommerce.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.Optional;

@Service
public class UserServiceImpl extends BaseServiceImpl<User, Long> implements UserService {

    private final UserRepository userRepository;

    @Autowired
    protected UserServiceImpl(UserRepository userRepository) {
        super(userRepository);
        this.userRepository = userRepository;
    }

    @Override
    public Optional<User> findByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(User.normalizeEmail(email));
    }

    @Override
    public Optional<User> findByPhoneNumber(String phoneNumber) {
        return userRepository.findByPhoneNumber(User.normalizePhone(phoneNumber));
    }

    @Override
    public Optional<User> findByLoginIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) return Optional.empty();
        identifier = identifier.trim();
        Optional<User> directMatch = userRepository.findByUsernameOrEmailOrPhoneNumber(identifier, User.normalizeEmail(identifier), identifier);
        if (directMatch.isPresent()) {
            return directMatch;
        }

        String normalizedPhoneIdentifier = User.normalizePhone(identifier);

        if (!normalizedPhoneIdentifier.equals(identifier)) {
            Optional<User> formattedMatch = userRepository.findByUsernameOrEmailOrPhoneNumber(
                    normalizedPhoneIdentifier, normalizedPhoneIdentifier, normalizedPhoneIdentifier);
            if (formattedMatch.isPresent()) return formattedMatch;
        }

        String mobile = User.normalizeMobile(identifier);
        return mobile.equals(normalizedPhoneIdentifier) ? Optional.empty() : userRepository.findByPhoneNumber(mobile);
    }

    @Override
    public boolean existsByUsername(String username) {
        return userRepository.existsByUsername(username.trim());
    }

    @Override
    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(User.normalizeEmail(email));
    }

    @Override
    public boolean existsByPhoneNumber(String phoneNumber) {
        return userRepository.existsByPhoneNumber(User.normalizePhone(phoneNumber));
    }

    @Override
    public User save(User user) {
        try {
            return userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            for (Throwable cause = ex; cause != null; cause = cause.getCause()) {
                if (cause instanceof ConstraintViolationException violation
                        && violation.getConstraintName() != null
                        && violation.getConstraintName().toLowerCase(Locale.ROOT).contains("uk_users_")) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT, "Account identifier already in use", ex);
                }
            }
            throw ex;
        }
    }
}
